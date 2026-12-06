
create table if not exists iris.background_receivers (
 user_id uuid not null, device_id uuid not null, session_id uuid not null,
 token_hash bytea not null unique, last_poll timestamptz not null default now(),
 primary key(user_id,device_id),
 foreign key(user_id,device_id) references public.iris_devices(user_id,id) on delete cascade
);
alter table iris.background_receivers enable row level security;
revoke all on iris.background_receivers from public,anon,authenticated;
create or replace function iris.background_register(p_device uuid,p_token text) returns boolean language plpgsql security definer set search_path='' as $$
declare u uuid:=auth.uid(); s uuid;
begin
 if u is null or p_device is null or not exists(select 1 from public.iris_devices d where d.user_id=u and d.id=p_device) then raise exception 'Unauthorized device' using errcode='42501';end if;
 if p_token is null then delete from iris.background_receivers where user_id=u and device_id=p_device;return true;end if;
 if p_token !~ '^[0-9a-f]{64}$' then raise exception 'Invalid receiver token' using errcode='22023';end if;
 s:=(auth.jwt()->>'session_id')::uuid;
 if s is null or not exists(select 1 from auth.sessions a where a.id=s and a.user_id=u and (a.not_after is null or a.not_after>now())) then raise exception 'Session invalid' using errcode='42501';end if;
 insert into iris.background_receivers(user_id,device_id,session_id,token_hash,last_poll) values(u,p_device,s,extensions.digest(p_token,'sha256'),now())
 on conflict(user_id,device_id) do update set session_id=excluded.session_id,token_hash=excluded.token_hash,last_poll=excluded.last_poll;
 return true;
end;$$;
create or replace function iris.background_ring(p_token text,p_decline uuid default null) returns jsonb language plpgsql security definer set search_path='' as $$
declare b iris.background_receivers%rowtype; c iris.voice_sessions%rowtype;
begin
 if p_token is null or p_token !~ '^[0-9a-f]{64}$' then return jsonb_build_object('authorized',false);end if;
 select r.* into b from iris.background_receivers r join auth.sessions s on s.id=r.session_id and s.user_id=r.user_id where r.token_hash=extensions.digest(p_token,'sha256') and (s.not_after is null or s.not_after>now());
 if not found then return jsonb_build_object('authorized',false);end if;
 if p_decline is not null then
  update iris.voice_sessions set state='declined',offer='v=0',answer=null,expires_at=now(),touched_at=now()
  where id=p_decline and callee=b.user_id and callee_device=b.device_id and state='ringing' and expires_at>now();
 end if;
 if b.last_poll<now()-interval '25 seconds' then
  update iris.background_receivers set last_poll=now() where user_id=b.user_id and device_id=b.device_id and token_hash=b.token_hash;
  update public.iris_devices set seen_at=now() where user_id=b.user_id and id=b.device_id and exists(select 1 from iris.background_receivers r where r.user_id=b.user_id and r.device_id=b.device_id and r.token_hash=b.token_hash);
 end if;
 select * into c from iris.voice_sessions where callee=b.user_id and callee_device=b.device_id and state='ringing' and expires_at>now() order by created_at limit 1;
 if not found then return jsonb_build_object('authorized',true,'call',null);end if;
 return jsonb_build_object('authorized',true,'call',jsonb_build_object('id',c.id,'peer',c.caller_label,'expires_at',c.expires_at));
end;$$;
revoke all on function iris.background_register(uuid,text) from public,anon,authenticated;
revoke all on function iris.background_ring(text,uuid) from public,anon,authenticated;
grant execute on function iris.background_register(uuid,text) to authenticated;
grant execute on function iris.background_ring(text,uuid) to anon,authenticated;
grant usage on schema iris to anon;
create or replace function public.iris_background_register(p_device uuid,p_token text) returns boolean language sql security invoker set search_path='' as $$select iris.background_register(p_device,p_token)$$;
create or replace function public.iris_background_ring(p_token text,p_decline uuid default null) returns jsonb language sql security invoker set search_path='' as $$select iris.background_ring(p_token,p_decline)$$;
revoke all on function public.iris_background_register(uuid,text) from public,anon,authenticated;
revoke all on function public.iris_background_ring(text,uuid) from public,anon,authenticated;
grant execute on function public.iris_background_register(uuid,text) to authenticated;
grant execute on function public.iris_background_ring(text,uuid) to anon,authenticated;
