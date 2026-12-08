-- Restricted background actions use the existing revocable device/session token.
create or replace function iris.background_message(p_token text,p_action text default 'poll',p_peer uuid default null,p_id uuid default null,p_body text default null) returns jsonb language plpgsql security definer set search_path='' as $$
declare b iris.background_receivers%rowtype; m iris.connect_messages%rowtype; d integer:=0; prefs jsonb; name text;
begin
 if p_token is null or p_token !~ '^[0-9a-f]{64}$' then return jsonb_build_object('authorized',false);end if;
 select r.* into b from iris.background_receivers r join auth.sessions s on s.id=r.session_id and s.user_id=r.user_id where r.token_hash=extensions.digest(p_token,'sha256') and (s.not_after is null or s.not_after>now());
 if not found then return jsonb_build_object('authorized',false);end if;
 if p_action='send' then
  if p_peer is null or p_peer=b.user_id or p_id is null or p_body is null or length(trim(p_body)) not between 1 and 4000 or not exists(select 1 from iris.connect_contacts where owner=b.user_id and peer=p_peer) then raise exception 'Invalid contact or message';end if;
  perform pg_advisory_xact_lock(hashtextextended(b.user_id::text,734));
  select cp.prefs->'protection'->'message' into prefs from iris.chat_preferences cp where owner=b.user_id;
  if prefs->'enabled'='true'::jsonb and coalesce(prefs->>'seconds','') ~ '^[0-9]{1,4}$' then d:=least(3600,greatest(1,(prefs->>'seconds')::integer));end if;
  if (select count(*) from iris.connect_messages where sender=b.user_id and created_at>now()-interval '1 minute')>=60 then raise exception 'Message limit reached';end if;
  insert into iris.connect_messages(id,sender,recipient,body,release_at) values(p_id,b.user_id,p_peer,trim(p_body),now()+make_interval(secs=>d)) on conflict(id) do nothing;
  if not exists(select 1 from iris.connect_messages where id=p_id and sender=b.user_id and recipient=p_peer and body=trim(p_body)) then raise exception 'Message conflict';end if;
  return jsonb_build_object('authorized',true,'sent',true);
 elsif p_action='read' then
  update iris.connect_messages set read_at=now() where id=p_id and recipient=b.user_id and sender=p_peer and not deleted and not recipient_hidden and release_at<=now() and read_at is null;
 elsif p_action<>'poll' then raise exception 'Invalid action';end if;
 select * into m from iris.connect_messages where recipient=b.user_id and read_at is null and not deleted and not recipient_hidden and release_at<=now() order by created_at desc limit 1;
 if not found then return jsonb_build_object('authorized',true,'message',null);end if;
 select username into name from public.iris_accounts where user_id=m.sender;
 return jsonb_build_object('authorized',true,'message',jsonb_build_object('id',m.id,'peer',m.sender,'name',name,'body',case when m.mime_type is null then left(m.body,500) else case split_part(m.mime_type,'/',1) when 'image' then 'Photo' when 'video' then 'Video' else 'Voice message' end end));
end $$;
revoke all on function iris.background_message(text,text,uuid,uuid,text) from public,anon,authenticated;
grant execute on function iris.background_message(text,text,uuid,uuid,text) to anon,authenticated;
create or replace function public.iris_background_message(p_token text,p_action text default 'poll',p_peer uuid default null,p_id uuid default null,p_body text default null) returns jsonb language sql security invoker set search_path='' as $$select iris.background_message(p_token,p_action,p_peer,p_id,p_body)$$;
revoke all on function public.iris_background_message(text,text,uuid,uuid,text) from public,anon,authenticated;
grant execute on function public.iris_background_message(text,text,uuid,uuid,text) to anon,authenticated;
