
-- Keep the first real call as a durable contact without overwriting private edits.
create function iris.save_call_contacts() returns trigger language plpgsql security definer set search_path='' as $$
begin
 if new.caller<>new.callee then
  insert into iris.connect_contacts(owner,peer,saved) values(new.caller,new.callee,true),(new.callee,new.caller,true)
  on conflict(owner,peer) do update set saved=true where not iris.connect_contacts.saved;
 end if;
 return new;
end $$;
revoke all on function iris.save_call_contacts() from public,anon,authenticated;
create trigger iris_save_call_contacts after insert on iris.connect_calls for each row execute function iris.save_call_contacts();
insert into iris.connect_contacts(owner,peer,saved)
select caller,callee,true from iris.connect_calls where caller<>callee
union select callee,caller,true from iris.connect_calls where caller<>callee
on conflict(owner,peer) do update set saved=true where not iris.connect_contacts.saved;
-- Consent metadata only; no recording bytes are sent to the database.
create table iris.recording_consent(
 call_id uuid primary key references iris.voice_sessions(id) on delete cascade,
 requester text not null check(requester in ('out','in')),
 status text not null check(status in ('requested','approved','stopped','declined')),
 revision uuid not null default gen_random_uuid(),
 updated_at timestamptz not null default now()
);
alter table iris.recording_consent enable row level security;
revoke all on iris.recording_consent from public,anon,authenticated;
create function iris.call_recording(p_device uuid,p_call uuid,p_action text default 'poll',p_revision uuid default null)
returns jsonb language plpgsql security definer set search_path='' as $$
declare u uuid:=auth.uid(); s iris.voice_sessions%rowtype; r iris.recording_consent%rowtype; side text;
begin
 if u is null then raise exception 'Sign in required' using errcode='42501';end if;
 select * into s from iris.voice_sessions where id=p_call and ((caller=u and caller_device=p_device) or (callee=u and callee_device=p_device));
 if not found then raise exception 'Unknown call' using errcode='42501';end if;
 side:=case when s.caller=u and s.caller_device=p_device then 'out' else 'in' end;
 if s.state<>'answered' or s.expires_at<=now() then return jsonb_build_object('status','stopped','side',side);end if;
 perform pg_catalog.pg_advisory_xact_lock(pg_catalog.hashtextextended(p_call::text,481));
 select * into r from iris.recording_consent where call_id=p_call;
 if p_action='request' then
  if r.status is null or r.status in ('stopped','declined') then
   insert into iris.recording_consent(call_id,requester,status) values(p_call,side,'requested')
   on conflict(call_id) do update set requester=excluded.requester,status='requested',revision=gen_random_uuid(),updated_at=now() returning * into r;
  end if;
 elsif p_action in ('approve','decline') then
  if r.status='requested' and r.requester<>side and r.revision=p_revision then
   update iris.recording_consent set status=case when p_action='approve' then 'approved' else 'declined' end,updated_at=now() where call_id=p_call returning * into r;
  end if;
 elsif p_action='stop' then
  if r.status in ('requested','approved') and r.revision=p_revision then update iris.recording_consent set status='stopped',updated_at=now() where call_id=p_call returning * into r;end if;
 elsif p_action<>'poll' then raise exception 'Invalid recording action';end if;
 return jsonb_build_object('status',coalesce(r.status,'idle'),'requester',r.requester,'revision',r.revision,'side',side);
end $$;
revoke all on function iris.call_recording(uuid,uuid,text,uuid) from public,anon,authenticated;
grant execute on function iris.call_recording(uuid,uuid,text,uuid) to authenticated;
create function public.iris_call_recording(p_device uuid,p_call uuid,p_action text default 'poll',p_revision uuid default null)
returns jsonb language sql security invoker set search_path='' as $$select iris.call_recording(p_device,p_call,p_action,p_revision)$$;
revoke all on function public.iris_call_recording(uuid,uuid,text,uuid) from public,anon,authenticated;
grant execute on function public.iris_call_recording(uuid,uuid,text,uuid) to authenticated;
