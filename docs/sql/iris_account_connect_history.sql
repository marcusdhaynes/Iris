
create table iris.connect_calls(
 id uuid primary key, caller uuid not null references public.iris_accounts(user_id) on delete cascade, callee uuid not null references public.iris_accounts(user_id) on delete cascade,
 created_at timestamptz not null, answered_at timestamptz, ended_at timestamptz, expires_at timestamptz not null, state text not null);
create table iris.connect_messages(id uuid primary key, sender uuid not null references public.iris_accounts(user_id) on delete cascade, recipient uuid not null references public.iris_accounts(user_id) on delete cascade, body text not null check(length(body) between 1 and 4000), created_at timestamptz not null default now(), read_at timestamptz, check(sender<>recipient));
create table iris.connect_contacts(owner uuid not null references public.iris_accounts(user_id) on delete cascade, peer uuid not null references public.iris_accounts(user_id) on delete cascade, nickname text not null default '', phone text not null default '', email text not null default '', notes text not null default '', saved boolean not null default false, read_at timestamptz, primary key(owner,peer),check(owner<>peer));
create table iris.connect_friends(sender uuid not null references public.iris_accounts(user_id) on delete cascade, recipient uuid not null references public.iris_accounts(user_id) on delete cascade, accepted boolean not null default false, primary key(sender,recipient),check(sender<>recipient));
create unique index connect_friends_pair on iris.connect_friends(least(sender,recipient),greatest(sender,recipient));
create index connect_calls_caller on iris.connect_calls(caller,created_at desc);
create index connect_calls_callee on iris.connect_calls(callee,created_at desc);
create index connect_messages_sender on iris.connect_messages(sender,created_at desc);
create index connect_messages_recipient on iris.connect_messages(recipient,created_at desc);
create index connect_friends_recipient on iris.connect_friends(recipient);
alter table iris.connect_calls enable row level security;
alter table iris.connect_messages enable row level security;
alter table iris.connect_contacts enable row level security;
alter table iris.connect_friends enable row level security;
revoke all on iris.connect_calls,iris.connect_messages,iris.connect_contacts,iris.connect_friends from public,anon,authenticated;
create function iris.capture_connect_call() returns trigger language plpgsql security definer set search_path='' as $$
begin
 if new.caller=new.callee then return new; end if;
 insert into iris.connect_calls(id,caller,callee,created_at,answered_at,ended_at,expires_at,state)
 values(new.id,new.caller,new.callee,new.created_at,case when new.state='answered' then now() end,case when new.state in ('ended','declined') then now() end,new.expires_at,new.state)
 on conflict(id) do update set answered_at=coalesce(iris.connect_calls.answered_at,excluded.answered_at),ended_at=coalesce(iris.connect_calls.ended_at,excluded.ended_at),expires_at=excluded.expires_at,state=excluded.state
 where (iris.connect_calls.state,iris.connect_calls.expires_at) is distinct from (excluded.state,excluded.expires_at);
 return new;
end $$;
revoke all on function iris.capture_connect_call() from public,anon,authenticated;
create trigger iris_capture_connect_call after insert or update of state,expires_at on iris.voice_sessions for each row execute function iris.capture_connect_call();
create function iris.connect(p_action text,p_peer uuid default null,p_id uuid default null,p_body text default null,p_data jsonb default '{}'::jsonb) returns jsonb language plpgsql security definer set search_path='' as $$
declare u uuid:=auth.uid(); result jsonb; target uuid:=p_peer;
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
   union select recipient from iris.connect_messages where sender=u union select sender from iris.connect_messages where recipient=u
   union select peer from iris.connect_contacts where owner=u and saved
   union select recipient from iris.connect_friends where sender=u union select sender from iris.connect_friends where recipient=u
  )
  select jsonb_build_object('peers',coalesce((select jsonb_agg(jsonb_build_object('id',a.user_id,'username',a.username,'number',case when a.chosen_digits is not null then '+'||a.iris_prefix||a.chosen_digits end,'nickname',c.nickname,'phone',c.phone,'email',c.email,'notes',c.notes,'saved',coalesce(c.saved,false),'read_at',c.read_at,'friend',case when f.accepted then 'accepted' when f.sender=u then 'outgoing' when f.recipient=u then 'incoming' else 'none' end)) from peers p join public.iris_accounts a on a.user_id=p.id left join iris.connect_contacts c on c.owner=u and c.peer=p.id left join iris.connect_friends f on least(f.sender,f.recipient)=least(u,p.id) and greatest(f.sender,f.recipient)=greatest(u,p.id)), '[]'::jsonb),
   'calls',coalesce((select jsonb_agg(to_jsonb(c)) from (select id,case when caller=u then callee else caller end as peer,case when caller=u then 'outgoing' else 'incoming' end as direction,created_at,answered_at,coalesce(ended_at,case when expires_at<=now() then expires_at end) as ended_at,case when state in ('ringing','answered') and expires_at<=now() then 'ended' else state end as state from iris.connect_calls where caller=u or callee=u order by created_at desc limit 500)c),'[]'::jsonb),
   'messages',coalesce((select jsonb_agg(to_jsonb(m)) from (select id,case when sender=u then recipient else sender end as peer,case when sender=u then 'outgoing' else 'incoming' end as direction,body,created_at,read_at from iris.connect_messages where sender=u or recipient=u order by created_at desc limit 500)m),'[]'::jsonb)) into result;
  return result;
 end if;
 if target is null or target=u or not exists(select 1 from public.iris_accounts where user_id=target) then raise exception 'Invalid Iris contact'; end if;
 if p_action='send' then
  if p_id is null or p_body is null or length(trim(p_body)) not between 1 and 4000 then raise exception 'Invalid message';end if;
  if (select count(*) from iris.connect_messages where sender=u and created_at>now()-interval '1 minute')>=60 then raise exception 'Message limit reached'; end if;
  insert into iris.connect_messages(id,sender,recipient,body) values(p_id,u,target,trim(p_body)) on conflict(id) do nothing;
  if not exists(select 1 from iris.connect_messages where id=p_id and sender=u and recipient=target and body=trim(p_body)) then raise exception 'Message ID conflict'; end if;
 elsif p_action='save' then
  insert into iris.connect_contacts(owner,peer,saved,nickname,phone,email,notes) values(u,target,true,left(coalesce(p_data->>'nickname',''),80),left(coalesce(p_data->>'phone',''),80),left(coalesce(p_data->>'email',''),254),left(coalesce(p_data->>'notes',''),2000))
  on conflict(owner,peer) do update set saved=true,nickname=excluded.nickname,phone=excluded.phone,email=excluded.email,notes=excluded.notes;
 elsif p_action='read' then
  insert into iris.connect_contacts(owner,peer,read_at) values(u,target,now()) on conflict(owner,peer) do update set read_at=now();
  update iris.connect_messages set read_at=now() where recipient=u and sender=target and read_at is null;
 elsif p_action='friend' then
  insert into iris.connect_friends(sender,recipient) values(u,target) on conflict do nothing;
 elsif p_action='accept' then
  update iris.connect_friends set accepted=true where sender=target and recipient=u;
 elsif p_action='decline' then
  delete from iris.connect_friends where sender=target and recipient=u and not accepted;
 else raise exception 'Unknown Connect action'; end if;
 return jsonb_build_object('ok',true);
end $$;
revoke all on function iris.connect(text,uuid,uuid,text,jsonb) from public,anon,authenticated;
grant execute on function iris.connect(text,uuid,uuid,text,jsonb) to authenticated;
create function public.iris_connect(p_action text,p_peer uuid default null,p_id uuid default null,p_body text default null,p_data jsonb default '{}'::jsonb) returns jsonb language sql security invoker set search_path='' as $$select iris.connect(p_action,p_peer,p_id,p_body,p_data)$$;
revoke all on function public.iris_connect(text,uuid,uuid,text,jsonb) from public,anon,authenticated;
grant execute on function public.iris_connect(text,uuid,uuid,text,jsonb) to authenticated;
