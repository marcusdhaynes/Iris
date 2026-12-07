create extension if not exists pg_cron;
create table if not exists iris.chat_preferences(owner uuid primary key references public.iris_accounts(user_id) on delete cascade, prefs jsonb not null default '{}'::jsonb, revision bigint not null default 1);
alter table iris.chat_preferences enable row level security;
revoke all on iris.chat_preferences from public,anon,authenticated;
create table if not exists iris.scheduled_messages(id uuid primary key, owner uuid not null references public.iris_accounts(user_id) on delete cascade, peer uuid not null references public.iris_accounts(user_id) on delete cascade, body text not null check(length(body) between 1 and 4000), mode text not null check(mode in ('once','routine')), every_n integer not null check(every_n between 1 and 100000), unit text not null check(unit in ('seconds','minutes','hours','days','weeks','months','years')), zone text not null, next_at timestamptz not null, end_at timestamptz not null, delay_seconds integer not null check(delay_seconds between 0 and 3600), active boolean not null default true, created_at timestamptz not null default now(), check(owner<>peer),check(end_at>=next_at or not active));
alter table iris.scheduled_messages enable row level security;
revoke all on iris.scheduled_messages from public,anon,authenticated;
create index if not exists iris_schedule_due on iris.scheduled_messages(next_at) where active;
create or replace function iris.advance_schedule(at_time timestamptz,n integer,unit_name text,zone_name text) returns timestamptz language sql stable set search_path='' as $$
select case unit_name when 'seconds' then at_time+make_interval(secs=>n) when 'minutes' then at_time+make_interval(mins=>n) when 'hours' then at_time+make_interval(hours=>n) else ((at_time at time zone zone_name)+case unit_name when 'days' then make_interval(days=>n) when 'weeks' then make_interval(weeks=>n) when 'months' then make_interval(months=>n) when 'years' then make_interval(years=>n) end) at time zone zone_name end
$$;
revoke all on function iris.advance_schedule(timestamptz,integer,text,text) from public,anon,authenticated;
create or replace function iris.run_scheduled_messages() returns integer language plpgsql security definer set search_path='' as $$
declare job iris.scheduled_messages%rowtype; next_time timestamptz; sent_count integer:=0; tick timestamptz:=clock_timestamp();
begin
 for job in select * from iris.scheduled_messages where active and next_at<=tick order by next_at limit 100 for update skip locked loop
  if (job.mode='once' or tick<job.end_at+interval '1 second') and job.next_at<=job.end_at and (select count(*) from iris.connect_messages where sender=job.owner and created_at>tick-interval '1 minute')<60 then
   insert into iris.connect_messages(id,sender,recipient,body,created_at,release_at) values(gen_random_uuid(),job.owner,job.peer,job.body,tick,tick+make_interval(secs=>job.delay_seconds));
   sent_count:=sent_count+1;
  else
   if job.next_at<=job.end_at and (job.mode='once' or tick<job.end_at+interval '1 second') then continue;end if;
  end if;
  if job.mode='once' or tick>=job.end_at then update iris.scheduled_messages set active=false where id=job.id;
  else
   next_time:=iris.advance_schedule(job.next_at,job.every_n,job.unit,job.zone);
   if next_time<=tick then next_time:=iris.advance_schedule(tick,job.every_n,job.unit,job.zone);end if;
   update iris.scheduled_messages set next_at=next_time,active=next_time<=job.end_at where id=job.id;
  end if;
 end loop;
 return sent_count;
end $$;
revoke all on function iris.run_scheduled_messages() from public,anon,authenticated;
create or replace function iris.chat_extended(p_action text,p_peer uuid,p_id uuid,p_body text,p_data jsonb) returns jsonb language plpgsql security definer set search_path='' as $$
declare u uuid:=auth.uid(); prefs_result jsonb; rev bigint; start_time timestamptz; end_time timestamptz; n integer; unit_name text; zone_name text; mode_name text; delay_n integer; schedule_row iris.scheduled_messages%rowtype;
begin
 if u is null or not exists(select 1 from public.iris_accounts where user_id=u) then raise exception 'Sign in to Iris' using errcode='42501';end if;
 if p_action='preferences_get' then
  select prefs,revision into prefs_result,rev from iris.chat_preferences where owner=u;
  return jsonb_build_object('prefs',coalesce(prefs_result,'{}'::jsonb),'revision',coalesce(rev,0));
 elsif p_action='preferences_save' then
  if jsonb_typeof(p_data) is distinct from 'object' or octet_length(p_data::text)>1500000 or exists(select 1 from jsonb_object_keys(p_data) k where k not in ('chat','protection','recents','appearance','autoAnswer')) then raise exception 'Invalid preferences';end if;
  insert into iris.chat_preferences(owner,prefs) values(u,p_data) on conflict(owner) do update set prefs=iris.chat_preferences.prefs||excluded.prefs,revision=iris.chat_preferences.revision+1 returning prefs,revision into prefs_result,rev;
  return jsonb_build_object('prefs',prefs_result,'revision',rev);
 elsif p_action='schedule_list' then
  return coalesce((select jsonb_agg(to_jsonb(j) order by j.next_at) from (select id,peer,body,mode,every_n,unit,zone,next_at,end_at from iris.scheduled_messages where owner=u and active)j),'[]'::jsonb);
 elsif p_action='schedule_cancel' then
  update iris.scheduled_messages set active=false where owner=u and id=p_id;
  return jsonb_build_object('ok',true);
 elsif p_action='schedule_create' then
  if p_peer is null or p_peer=u or not exists(select 1 from public.iris_accounts where user_id=p_peer) or p_id is null or p_body is null or length(trim(p_body)) not between 1 and 4000 then raise exception 'Invalid scheduled message';end if;
  select * into schedule_row from iris.scheduled_messages where id=p_id;
  if found then
   if schedule_row.owner<>u or schedule_row.peer<>p_peer or schedule_row.body<>trim(p_body) then raise exception 'Schedule ID conflict';end if;
   return jsonb_build_object('ok',true,'id',p_id);
  end if;
  perform pg_advisory_xact_lock(hashtextextended(u::text,732));
  mode_name:=p_data->>'mode';start_time:=(p_data->>'start')::timestamptz;
  end_time:=case when mode_name='once' then start_time else (p_data->>'end')::timestamptz end;
  n:=coalesce((p_data->>'every')::integer,1);unit_name:=coalesce(p_data->>'unit','days');zone_name:=coalesce(p_data->>'zone','UTC');delay_n:=coalesce((p_data->>'delay_seconds')::integer,0);
  if mode_name is null or mode_name not in ('once','routine') or start_time is null or end_time is null or start_time<clock_timestamp()-interval '2 seconds' or end_time<start_time or end_time>clock_timestamp()+interval '100 years' or n not between 1 and 100000 or unit_name not in ('seconds','minutes','hours','days','weeks','months','years') or delay_n not between 0 and 3600 or not exists(select 1 from pg_timezone_names where name=zone_name) then raise exception 'Invalid schedule';end if;
  if (select count(*) from iris.scheduled_messages where owner=u and active)>=100 then raise exception 'Schedule limit reached';end if;
  insert into iris.scheduled_messages(id,owner,peer,body,mode,every_n,unit,zone,next_at,end_at,delay_seconds) values(p_id,u,p_peer,trim(p_body),mode_name,n,unit_name,zone_name,start_time,end_time,delay_n);
  return jsonb_build_object('ok',true,'id',p_id);
 end if;
 raise exception 'Unknown extended action';
end $$;
revoke all on function iris.chat_extended(text,uuid,uuid,text,jsonb) from public,anon,authenticated;
grant execute on function iris.chat_extended(text,uuid,uuid,text,jsonb) to authenticated;
create or replace function public.iris_connect(p_action text,p_peer uuid default null,p_id uuid default null,p_body text default null,p_data jsonb default '{}'::jsonb) returns jsonb language sql security invoker set search_path='' as $$
select case when p_action in ('preferences_get','preferences_save','schedule_list','schedule_cancel','schedule_create') then iris.chat_extended(p_action,p_peer,p_id,p_body,p_data) else iris.connect(p_action,p_peer,p_id,p_body,p_data) end
$$;
select cron.schedule('iris-send-scheduled','1 second','select iris.run_scheduled_messages()');
