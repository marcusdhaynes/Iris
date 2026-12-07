CREATE OR REPLACE FUNCTION iris.call_recording(p_device uuid, p_call uuid, p_action text DEFAULT 'poll'::text, p_revision uuid DEFAULT NULL::uuid)
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO ''
AS $function$
declare u uuid:=auth.uid(); s iris.voice_sessions%rowtype; r iris.recording_consent%rowtype; side text;
begin
 if u is null then raise exception 'Sign in required' using errcode='42501';end if;
 select * into s from iris.voice_sessions where id=p_call and ((caller=u and caller_device=p_device) or (callee=u and callee_device=p_device));
 if not found then raise exception 'Unknown call' using errcode='42501';end if;
 side:=case when s.caller=u and s.caller_device=p_device then 'out' else 'in' end;
 if s.state<>'answered' or s.expires_at<=now() then return jsonb_build_object('status','stopped','side',side);end if;
 perform pg_catalog.pg_advisory_xact_lock(pg_catalog.hashtextextended(p_call::text,481));
 select * into r from iris.recording_consent where call_id=p_call;
 if p_action='record_self' then
  -- The authenticated participant explicitly authorizes recording their own call.
  -- Keep the recording state visible to both endpoints; never upload audio.
  if r.status is null or r.status in ('stopped','declined') then
   insert into iris.recording_consent(call_id,requester,status) values(p_call,side,'approved')
   on conflict(call_id) do update set requester=excluded.requester,status='approved',revision=gen_random_uuid(),updated_at=now() returning * into r;
  end if;
 elsif p_action='request' then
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
end $function$
;
