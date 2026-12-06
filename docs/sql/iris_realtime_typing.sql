-- Applied migration: iris_realtime_typing.
create table if not exists public.iris_typing (
 sender uuid not null references public.iris_accounts(user_id) on delete cascade,
 recipient uuid not null references public.iris_accounts(user_id) on delete cascade,
 device_id uuid not null, typing boolean not null default false, expires_at timestamptz not null,
 primary key(sender,recipient,device_id), check(sender<>recipient)
);
alter table public.iris_typing enable row level security;
revoke all on public.iris_typing from public,anon,authenticated;
grant select on public.iris_typing to authenticated;
create policy iris_typing_recipient on public.iris_typing for select to authenticated using (recipient=(select auth.uid()));
create or replace function iris.set_typing(p_device uuid,p_peer uuid,p_typing boolean) returns boolean language plpgsql security definer set search_path='' as $$
declare u uuid:=auth.uid(); prior public.iris_typing%rowtype;
begin
 if u is null or u=p_peer or not exists(select 1 from public.iris_devices d where d.user_id=u and d.id=p_device) or not exists(select 1 from public.iris_accounts a where a.user_id=p_peer) then raise exception 'Invalid typing participant' using errcode='42501';end if;
 select * into prior from public.iris_typing where sender=u and recipient=p_peer and device_id=p_device;
 if p_typing and prior.typing and prior.expires_at>now()+interval '3 seconds' then return true;end if;
 insert into public.iris_typing(sender,recipient,device_id,typing,expires_at) values(u,p_peer,p_device,p_typing,now()+case when p_typing then interval '5 seconds' else interval '0 seconds' end)
 on conflict(sender,recipient,device_id) do update set typing=excluded.typing,expires_at=excluded.expires_at;
 return true;
end;$$;
revoke all on function iris.set_typing(uuid,uuid,boolean) from public,anon,authenticated;
grant execute on function iris.set_typing(uuid,uuid,boolean) to authenticated;
create or replace function public.iris_set_typing(p_device uuid,p_peer uuid,p_typing boolean) returns boolean language sql security invoker set search_path='' as $$select iris.set_typing(p_device,p_peer,p_typing)$$;
revoke all on function public.iris_set_typing(uuid,uuid,boolean) from public,anon,authenticated;
grant execute on function public.iris_set_typing(uuid,uuid,boolean) to authenticated;
alter publication supabase_realtime add table public.iris_typing;
