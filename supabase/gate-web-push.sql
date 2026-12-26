-- Gate notifications: additive schema only. No changes to gate reservation/dispatch.
begin;
create table public.gate_push_keys (
  id smallint primary key check(id=1), public_key text not null, private_key text not null
);
create table public.gate_push_subscriptions (
  device_hash text primary key references public.gate_device_sessions(token_hash) on delete cascade,
  endpoint text not null, keys jsonb not null, updated_at timestamptz not null default now()
);
create table public.gate_attempt_events (
  id uuid primary key default gen_random_uuid(),
  access_id uuid not null references public.gate_access_pilot(id),
  command_id uuid references public.gate_live_commands(id),
  occurred_at timestamptz not null, reservation text not null, room text not null,
  attempt integer, max_uses integer not null, result text not null
);
create index gate_attempt_events_time on public.gate_attempt_events(occurred_at desc);
create index gate_attempt_events_access on public.gate_attempt_events(access_id,result,occurred_at desc);
create index gate_attempt_events_command on public.gate_attempt_events(command_id);
alter table public.gate_push_keys enable row level security;
alter table public.gate_push_subscriptions enable row level security;
alter table public.gate_attempt_events enable row level security;
revoke all on public.gate_push_keys,public.gate_push_subscriptions,public.gate_attempt_events from public,anon,authenticated;
grant select,insert,update,delete on public.gate_push_keys,public.gate_push_subscriptions,public.gate_attempt_events to service_role;
commit;
