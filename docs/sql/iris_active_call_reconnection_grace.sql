CREATE OR REPLACE FUNCTION iris.voice(p_action text, p_device uuid, p_id uuid DEFAULT NULL::uuid, p_target text DEFAULT NULL::text, p_peer_device uuid DEFAULT NULL::uuid, p_sdp text DEFAULT NULL::text, p_revision integer DEFAULT 1)
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO ''
AS $function$
declare u uuid:=auth.uid(); r iris.voice_sessions%rowtype; target_user uuid; target_device uuid; label text; from_label text; is_caller boolean; is_callee boolean; out_state text;
begin
 if u is null or not exists(select 1 from public.iris_devices where user_id=u and id=p_device) then raise exception 'Register this device first' using errcode='42501';end if;
 if p_action='start' then
  if p_sdp is null or length(p_sdp)>100000 or left(p_sdp,3)<>'v=0' or p_target is null or length(p_target)>80 then raise exception 'Invalid call request' using errcode='22023';end if;
  if p_target like 'device:%' then
   select user_id,id,name into target_user,target_device,label from public.iris_devices where user_id=u and 'device:'||id=p_target and id<>p_device;
   if target_device is null then return jsonb_build_object('error','Unknown receiving device.');end if;
   if p_peer_device is not null and p_peer_device<>target_device then raise exception 'Device mismatch' using errcode='42501';end if;
   p_peer_device:=target_device;
  elsif left(p_target,1)='@' then
   select user_id,'@'||username into target_user,label from public.iris_accounts where username=lower(substr(p_target,2));
  elsif left(p_target,1)='+' then
   select user_id,'+'||iris_prefix||chosen_digits into target_user,label from public.iris_accounts where chosen_digits is not null and '+'||iris_prefix||chosen_digits=p_target;
  elsif p_target like 'identity:%' or p_target like 'iris:%' or p_target like 'real:%' or p_target like 'burn:%' then
   select a.user_id,case when p_target like 'real:%' then a.real_number when p_target like 'iris:%' then '+'||a.iris_prefix||a.chosen_digits when p_target like 'burn:%' then 'Burn Number' else '@'||a.username end into target_user,label from public.iris_accounts a where a.user_id=u and (p_target='identity:'||a.identity or (a.chosen_digits is not null and p_target='iris:'||a.iris_number) or p_target='real:'||a.real_number or exists(select 1 from public.iris_burners b where b.user_id=u and b.expires_at>now() and p_target='burn:'||b.id));
  end if;
  if target_user is null then return jsonb_build_object('error','No Iris account matches that address.');end if;
  if p_peer_device is not null and target_user<>u then raise exception 'Cannot select another account device' using errcode='42501';end if;
  select id into target_device from public.iris_devices where user_id=target_user and (user_id<>u or id<>p_device) and (p_peer_device is null or id=p_peer_device) and seen_at>now()-interval '90 seconds' order by seen_at desc,id limit 1;
  if target_device is null then return jsonb_build_object('error','Recipient is offline. Open Iris on the receiving device.');end if;
  perform pg_catalog.pg_advisory_xact_lock(pg_catalog.hashtextextended(least(u::text,target_user::text),991));
  if target_user<>u then perform pg_catalog.pg_advisory_xact_lock(pg_catalog.hashtextextended(greatest(u::text,target_user::text),991));end if;
  if (select count(*) from iris.voice_sessions where caller=u and created_at>now()-interval '1 minute')>=10 then return jsonb_build_object('error','Too many call attempts. Try again shortly.');end if;
  if exists(select 1 from iris.voice_sessions where state in ('ringing','answered') and expires_at>now() and ((caller=u and caller_device=p_device) or (callee=u and callee_device=p_device) or (caller=target_user and caller_device=target_device) or (callee=target_user and callee_device=target_device))) then return jsonb_build_object('error','One of the devices is busy.');end if;
  select '@'||username into from_label from public.iris_accounts where user_id=u;
  if target_user=u then
   select name into from_label from public.iris_devices where user_id=u and id=p_device;
   select name into label from public.iris_devices where user_id=u and id=target_device;
  end if;
  insert into iris.voice_sessions(caller,callee,caller_device,callee_device,caller_label,callee_label,offer) values(u,target_user,p_device,target_device,from_label,coalesce(label,'Iris'),p_sdp) returning * into r;
 elsif p_action='poll' and p_id is null then
  select * into r from iris.voice_sessions where callee=u and callee_device=p_device and state='ringing' and expires_at>now() order by created_at limit 1;
  if not found then return null;end if;
 else
  select * into r from iris.voice_sessions where id=p_id and ((caller=u and caller_device=p_device) or (callee=u and callee_device=p_device)) for update;
  if not found then return null;end if;
  is_caller:=r.caller=u and r.caller_device=p_device;
  is_callee:=r.callee=u and r.callee_device=p_device;
  if r.state in ('ringing','answered') and r.expires_at<=now() then update iris.voice_sessions set state='ended',answer=null,offer='v=0',touched_at=now() where id=r.id returning * into r;end if;
  if p_action='answer' then
   if not is_callee or r.state not in ('ringing','answered') or r.answer is not null or p_revision<>r.revision or p_sdp is null or left(p_sdp,3)<>'v=0' or length(p_sdp)>100000 then return jsonb_build_object('error','Call is no longer available.');end if;
   update iris.voice_sessions set state='answered',answer=p_sdp,callee_seen=now(),expires_at=now()+interval '240 seconds',touched_at=now() where id=r.id returning * into r;
  elsif p_action='restart' then
   if not is_caller or r.state<>'answered' or r.revision<>p_revision or r.answer is null or r.revision>=4 or p_sdp is null or left(p_sdp,3)<>'v=0' or length(p_sdp)>100000 then return jsonb_build_object('error','Cannot reconnect this call.');end if;
   update iris.voice_sessions set offer=p_sdp,answer=null,revision=revision+1,expires_at=now()+interval '240 seconds',touched_at=now() where id=r.id returning * into r;
  elsif p_action in ('end','decline') then
   if r.state in ('ringing','answered') then update iris.voice_sessions set state=case when p_action='decline' and is_callee and r.state='ringing' then 'declined' else 'ended' end,offer='v=0',answer=null,expires_at=now(),touched_at=now() where id=r.id returning * into r;end if;
  elsif p_action='poll' then
   if r.state='answered' then
    if (is_caller and r.callee_seen<now()-interval '240 seconds') or (is_callee and r.caller_seen<now()-interval '240 seconds') then update iris.voice_sessions set state='ended',offer='v=0',answer=null,expires_at=now(),touched_at=now() where id=r.id returning * into r;
    else update iris.voice_sessions set caller_seen=case when is_caller then now() else caller_seen end,callee_seen=case when is_callee then now() else callee_seen end,expires_at=now()+interval '240 seconds' where id=r.id returning * into r;end if;
   end if;
  else raise exception 'Unknown call action' using errcode='22023';end if;
 end if;
 is_caller:=r.caller=u and r.caller_device=p_device;
 return jsonb_build_object('id',r.id,'side',case when is_caller then 'out' else 'in' end,'peer',case when is_caller then r.callee_label else r.caller_label end,'state',r.state,'offer',r.offer,'answer',r.answer,'revision',r.revision,'expires_at',r.expires_at);
end; $function$
;
