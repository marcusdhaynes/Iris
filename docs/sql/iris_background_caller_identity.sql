CREATE OR REPLACE FUNCTION iris.background_ring(p_token text, p_decline uuid DEFAULT NULL::uuid)
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO ''
AS $function$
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
 return jsonb_build_object('authorized',true,'call',jsonb_build_object('id',c.id,'peer',c.caller_label,'caller_id',c.caller,'expires_at',c.expires_at));
end;$function$
;
