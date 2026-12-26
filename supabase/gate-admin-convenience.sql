-- The same guest and room cannot receive two active links for the same local day,
-- even when the requested opening time changes.
begin;
create unique index gate_access_pilot_guest_room_local_day on public.gate_access_pilot
 (lower(reservation), lower(room), ((valid_from at time zone 'America/Santo_Domingo')::date))
 where revoked_at is null;
drop index public.gate_access_pilot_guest_room_date;
-- Special intervals can cross midnight. Prevent overlapping links for the same guest/room.
create extension if not exists btree_gist with schema extensions;
set local search_path=public,extensions,pg_catalog;
alter table public.gate_access_pilot add constraint gate_access_no_overlap
 exclude using gist (lower(reservation) with =, lower(room) with =, tstzrange(valid_from,expires_at,'[)') with &&)
 where (revoked_at is null);
-- Remember this device without storing the administrator's account credentials.
-- These random bearer tokens are gate-only, revocable, and expire after 30 days.
create table public.gate_device_sessions (
 token_hash text primary key check(token_hash ~ '^[a-f0-9]{64}$'),
 user_id uuid not null references public.gate_admins(user_id) on delete cascade,
 auth_session_id uuid not null references auth.sessions(id) on delete cascade,
 created_at timestamptz not null default now(),
 expires_at timestamptz not null,
 revoked_at timestamptz,
 check(expires_at>created_at and expires_at<=created_at+interval '31 days')
);
create index gate_device_sessions_owner on public.gate_device_sessions(user_id);
create index gate_device_sessions_auth on public.gate_device_sessions(auth_session_id);
alter table public.gate_device_sessions enable row level security;
revoke all on public.gate_device_sessions from public,anon,authenticated;
grant select,insert,update on public.gate_device_sessions to service_role;
-- Guarded deletion only of inactive pilot links (never real reservations or commands).
grant delete on public.gate_access_pilot to service_role;
commit;
