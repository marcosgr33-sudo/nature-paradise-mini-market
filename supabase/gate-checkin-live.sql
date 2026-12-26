-- Closed by default. Only a supervised commissioning test may be armed by the operator.
begin;
alter table public.gate_access_pilot add column live boolean not null default false;
create table public.gate_live_settings (
  id smallint primary key check(id=1),
  enabled boolean not null default false,
  test_permitted_until timestamptz,
  cycle_seconds integer check(cycle_seconds between 15 and 600),
  commissioned_at timestamptz,
  pending_id uuid,
  blocked boolean not null default false,
  next_command_at timestamptz not null default '-infinity',
  last_result text check(last_result in ('accepted','unknown')),
  check(not enabled or (commissioned_at is not null and cycle_seconds is not null and not blocked))
);
insert into public.gate_live_settings(id) values (1);
create table public.gate_live_commands (
 id uuid primary key default gen_random_uuid(),
 kind text not null check(kind in ('guest','test')),
 access_id uuid references public.gate_access_pilot(id),
 actor_id uuid references auth.users(id),
 attempt integer,
 created_at timestamptz not null default clock_timestamp(),
 finished_at timestamptz,
 result text not null default 'pending' check(result in ('pending','accepted','unknown')),
 check((kind='test' and actor_id is not null and access_id is null) or
       (kind='guest' and access_id is not null and actor_id is null and attempt between 1 and 2))
);
alter table public.gate_live_settings enable row level security;
alter table public.gate_live_commands enable row level security;
revoke all on public.gate_live_settings,public.gate_live_commands from public,anon,authenticated;
grant select,update on public.gate_live_settings to service_role;
grant select,insert,update on public.gate_live_commands to service_role;

-- Reserve exactly one command before the physical request. No automatic replay.
create function public.gate_reserve_live_command(p_kind text,p_hash text,p_expected integer,p_actor uuid)
returns jsonb language plpgsql security invoker set search_path = '' as $$
declare s public.gate_live_settings%rowtype; a public.gate_access_pilot%rowtype;
        t timestamptz; command_id uuid; remaining integer;
begin
 select * into s from public.gate_live_settings where id=1 for update;
 t:=clock_timestamp();
 if s.id is null or s.blocked or s.pending_id is not null then return jsonb_build_object('state','paused'); end if;
 if p_kind='test' then
   if s.enabled or s.test_permitted_until is null or s.test_permitted_until<=t or p_actor is null
      or not exists(select 1 from public.gate_admins where user_id=p_actor)
   then return jsonb_build_object('state','paused'); end if;
 elsif p_kind='guest' then
   if not s.enabled or s.commissioned_at is null or s.cycle_seconds is null then return jsonb_build_object('state','paused'); end if;
   select * into a from public.gate_access_pilot where token_hash=p_hash for update;
   if a.id is null or not a.live or a.revoked_at is not null or a.expires_at<=t then return jsonb_build_object('state','invalid','remaining',0); end if;
   remaining:=a.max_uses-a.uses_count;
   if remaining<=0 then return jsonb_build_object('state','used','remaining',0,'uses_count',a.uses_count,'max_uses',a.max_uses); end if;
   if a.valid_from>t then return jsonb_build_object('state','early','remaining',remaining,'uses_count',a.uses_count,'max_uses',a.max_uses); end if;
   if p_expected is null or p_expected<>a.uses_count then return jsonb_build_object('state','stale','remaining',remaining,'uses_count',a.uses_count,'max_uses',a.max_uses); end if;
 else return jsonb_build_object('state','invalid'); end if;
 if s.next_command_at>t then
   return jsonb_build_object('state','cooldown','remaining',remaining,'retry_after_seconds',ceil(extract(epoch from (s.next_command_at-t)))::integer,'uses_count',a.uses_count,'max_uses',a.max_uses);
 end if;
 if p_kind='guest' then
   -- Holding both locks serializes concurrent requests even from other reservations.
   update public.gate_access_pilot set uses_count=uses_count+1,claimed_at=coalesce(claimed_at,t),last_claim_at=t where id=a.id;
   insert into public.gate_live_commands(kind,access_id,attempt) values('guest',a.id,a.uses_count+1) returning id into command_id;
   remaining:=remaining-1;
 else
   insert into public.gate_live_commands(kind,actor_id) values('test',p_actor) returning id into command_id;
 end if;
 update public.gate_live_settings set pending_id=command_id,test_permitted_until=null where id=1;
 return jsonb_build_object('state','reserved','command_id',command_id,'remaining',remaining,'uses_count',case when p_kind='guest' then a.uses_count+1 end,'max_uses',a.max_uses);
end;
$$;
create function public.gate_finish_live_command(p_command uuid,p_result text)
returns jsonb language plpgsql security invoker set search_path = '' as $$
declare s public.gate_live_settings%rowtype; t timestamptz; secs integer;
begin
 if p_result not in ('accepted','unknown') then raise exception 'invalid result'; end if;
 select * into s from public.gate_live_settings where id=1 for update;
 if s.pending_id is distinct from p_command or p_command is null then raise exception 'invalid pending command'; end if;
 t:=clock_timestamp(); secs:=coalesce(s.cycle_seconds,120);
 update public.gate_live_commands set result=p_result,finished_at=t where id=p_command and result='pending';
 if not found then raise exception 'command missing'; end if;
 -- A timeout or unexpected response is not proof that the porton did not move.
 update public.gate_live_settings set pending_id=null,last_result=p_result,
   blocked=(blocked or p_result='unknown'),enabled=(enabled and p_result='accepted' and not blocked),
   next_command_at=t+make_interval(secs=>secs) where id=1;
 return jsonb_build_object('result',p_result,'retry_after_seconds',secs);
end;
$$;
revoke all on function public.gate_reserve_live_command(text,text,integer,uuid),public.gate_finish_live_command(uuid,text) from public,anon,authenticated;
grant execute on function public.gate_reserve_live_command(text,text,integer,uuid),public.gate_finish_live_command(uuid,text) to service_role;
commit;
