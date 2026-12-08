alter table iris.connect_messages add column if not exists reply_to uuid;
CREATE OR REPLACE FUNCTION iris.connect(p_action text, p_peer uuid DEFAULT NULL::uuid, p_id uuid DEFAULT NULL::uuid, p_body text DEFAULT NULL::text, p_data jsonb DEFAULT '{}'::jsonb)
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO ''
AS $function$
declare u uuid:=auth.uid(); result jsonb; target uuid:=p_peer; delay_seconds integer; mime text; payload bytea; msg_row iris.connect_messages%rowtype; v_body text; reply_id uuid;
begin
 if u is null or not exists(select 1 from public.iris_accounts where user_id=u) then raise exception 'Sign in to Iris' using errcode='42501'; end if;
 if p_action='lookup' then
  if p_body is null or length(p_body)>80 then raise exception 'Invalid address'; end if;
  select user_id into target from public.iris_accounts where user_id<>u and (('@'||username)=lower(trim(p_body)) or '+'||iris_prefix||chosen_digits=trim(p_body)) limit 1;
  if target is null then raise exception 'No matching Iris account'; end if;
  return (select jsonb_build_object('id',a.user_id,'username',a.username,'number',case when a.chosen_digits is not null then '+'||a.iris_prefix||a.chosen_digits end) from public.iris_accounts a where a.user_id=target);
 end if;
 if p_action='sync' then
  with peers as (
   select callee as id from iris.connect_calls where caller=u union select caller from iris.connect_calls where callee=u
   union select recipient from iris.connect_messages where sender=u and not deleted and not sender_hidden union select sender from iris.connect_messages where recipient=u and not deleted and not recipient_hidden
   union select peer from iris.connect_contacts where owner=u and saved
   union select recipient from iris.connect_friends where sender=u union select sender from iris.connect_friends where recipient=u
  )
  select jsonb_build_object('peers',coalesce((select jsonb_agg(jsonb_build_object('id',a.user_id,'username',a.username,'number',case when a.chosen_digits is not null then '+'||a.iris_prefix||a.chosen_digits end,'nickname',c.nickname,'phone',c.phone,'email',c.email,'notes',c.notes,'saved',coalesce(c.saved,false),'read_at',c.read_at,'friend',case when f.accepted then 'accepted' when f.sender=u then 'outgoing' when f.recipient=u then 'incoming' else 'none' end)) from peers p join public.iris_accounts a on a.user_id=p.id left join iris.connect_contacts c on c.owner=u and c.peer=p.id left join iris.connect_friends f on least(f.sender,f.recipient)=least(u,p.id) and greatest(f.sender,f.recipient)=greatest(u,p.id)), '[]'::jsonb),
   'calls',coalesce((select jsonb_agg(to_jsonb(c)) from (select id,case when caller=u then callee else caller end as peer,case when caller=u then 'outgoing' else 'incoming' end as direction,created_at,answered_at,coalesce(ended_at,case when expires_at<=now() then expires_at end) as ended_at,case when state in ('ringing','answered') and expires_at<=now() then 'ended' else state end as state from iris.connect_calls where caller=u or callee=u order by created_at desc limit 500)c),'[]'::jsonb),
   'messages',coalesce((select jsonb_agg(to_jsonb(m)) from (select id,case when sender=u then recipient else sender end as peer,case when sender=u then 'outgoing' else 'incoming' end as direction,case when sender=u or release_at<=now() then body else null end as body,created_at,read_at,release_at,(release_at>now()) as protected,mime_type,reply_to from iris.connect_messages where not deleted and ((sender=u and not sender_hidden) or (recipient=u and not recipient_hidden)) order by created_at desc)m),'[]'::jsonb)) into result;
  return result;
 end if;
 if target is null or target=u or not exists(select 1 from public.iris_accounts where user_id=target) then raise exception 'Invalid Iris contact'; end if;
 if p_action='send' then
  reply_id:=nullif(p_data->>'reply_to','')::uuid;
  if reply_id is not null and not exists(select 1 from iris.connect_messages where id=reply_id and not deleted and ((sender=u and recipient=target and not sender_hidden) or (recipient=u and sender=target and not recipient_hidden and release_at<=now()))) then raise exception 'Reply target unavailable' using errcode='42501';end if;
  delay_seconds:=coalesce((p_data->>'delay_seconds')::integer,0);
  if delay_seconds not between 0 and 3600 then raise exception 'Invalid delay';end if;
  mime:=p_data->>'mime_type';
  if mime is not null then
   if mime not in ('image/jpeg','image/png','image/webp','image/gif','image/avif','video/mp4','video/webm','video/quicktime','audio/mpeg','audio/mp4','audio/webm','audio/ogg','audio/wav','audio/aac','audio/x-m4a') or coalesce(length(p_data->>'media'),0) not between 1 and 5592408 then raise exception 'Invalid media';end if;
   payload:=decode(p_data->>'media','base64');
   if octet_length(payload) not between 1 and 4194304 then raise exception 'Invalid media size';end if;
  end if;
  v_body:=trim(p_body);
  if p_id is null or v_body is null or length(v_body) not between 1 and 4000 then raise exception 'Invalid message';end if;
  if (select count(*) from iris.connect_messages where sender=u and created_at>now()-interval '1 minute')>=60 then raise exception 'Message limit reached'; end if;
  insert into iris.connect_messages(id,sender,recipient,body,release_at,mime_type,media,reply_to) values(p_id,u,target,v_body,now()+make_interval(secs=>delay_seconds),mime,payload,reply_id) on conflict(id) do nothing;
  if not exists(select 1 from iris.connect_messages where id=p_id and sender=u and recipient=target and (deleted or (body=v_body and mime_type is not distinct from mime and media is not distinct from payload and reply_to is not distinct from reply_id))) then raise exception 'Message ID conflict'; end if;
 elsif p_action in ('delete','reveal','edit_pending','media') then
  select * into msg_row from iris.connect_messages where id=p_id and ((sender=u and recipient=target) or (recipient=u and sender=target)) for update;
  if not found then raise exception 'Message unavailable' using errcode='42501';end if;
  if p_action='delete' then
   if p_data->'only_me'='true'::jsonb then
    update iris.connect_messages set sender_hidden=sender_hidden or sender=u,recipient_hidden=recipient_hidden or recipient=u where id=msg_row.id;
   else
    update iris.connect_messages set deleted=true,body='[deleted]',media=null,mime_type=null where id=msg_row.id;
   end if;
  elsif p_action='media' then
   if msg_row.deleted or (msg_row.sender=u and msg_row.sender_hidden) or (msg_row.recipient=u and (msg_row.recipient_hidden or msg_row.release_at>now())) or msg_row.media is null then raise exception 'Media unavailable' using errcode='42501';end if;
   return jsonb_build_object('mime_type',msg_row.mime_type,'media',encode(msg_row.media,'base64'));
  else
   if msg_row.deleted or msg_row.sender<>u or msg_row.sender_hidden or msg_row.release_at<=now() then raise exception 'Message is no longer pending' using errcode='42501';end if;
   if p_action='reveal' then update iris.connect_messages set release_at=now() where id=msg_row.id;
   else
    if msg_row.mime_type is not null or p_body is null or length(trim(p_body)) not between 1 and 4000 then raise exception 'Invalid pending edit';end if;
    update iris.connect_messages set body=trim(p_body) where id=msg_row.id;
   end if;
  end if;
 elsif p_action='save' then
  insert into iris.connect_contacts(owner,peer,saved,nickname,phone,email,notes) values(u,target,true,left(coalesce(p_data->>'nickname',''),80),left(coalesce(p_data->>'phone',''),80),left(coalesce(p_data->>'email',''),254),left(coalesce(p_data->>'notes',''),2000))
  on conflict(owner,peer) do update set saved=true,nickname=excluded.nickname,phone=excluded.phone,email=excluded.email,notes=excluded.notes;
 elsif p_action='read' then
  insert into iris.connect_contacts(owner,peer,read_at) values(u,target,now()) on conflict(owner,peer) do update set read_at=now();
  update iris.connect_messages set read_at=now() where recipient=u and sender=target and read_at is null and not deleted and not recipient_hidden and release_at<=now();
 elsif p_action='friend' then
  insert into iris.connect_friends(sender,recipient) values(u,target) on conflict do nothing;
 elsif p_action='accept' then
  update iris.connect_friends set accepted=true where sender=target and recipient=u;
 elsif p_action='decline' then
  delete from iris.connect_friends where sender=target and recipient=u and not accepted;
 else raise exception 'Unknown Connect action'; end if;
 return jsonb_build_object('ok',true);
end $function$
;
