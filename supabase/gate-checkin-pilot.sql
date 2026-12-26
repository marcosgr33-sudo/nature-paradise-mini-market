-- Isolated dry-run tables in the existing project; no physical gate operation.
-- No client privileges. Admin membership must be explicitly assigned by the owner.
begin;
create table public.gate_admins (
  user_id uuid primary key references auth.users(id) on delete cascade
);
create table public.gate_access_pilot (
  id uuid primary key default gen_random_uuid(),
  reservation text not null check (length(reservation) between 1 and 80),
  room text not null check (length(room) between 1 and 40),
  token_hash text not null unique check (token_hash ~ '^[a-f0-9]{64}$'),
  valid_from timestamptz not null,
  expires_at timestamptz not null,
  created_by uuid not null references auth.users(id),
  created_at timestamptz not null default now(),
  claimed_at timestamptz,
  revoked_at timestamptz,
  check(expires_at > valid_from and expires_at <= valid_from + interval '36 hours')
);
create unique index gate_access_pilot_one_reference on public.gate_access_pilot(reservation) where revoked_at is null;
alter table public.gate_admins enable row level security;
alter table public.gate_access_pilot enable row level security;
revoke all on public.gate_admins, public.gate_access_pilot from public, anon, authenticated;
grant select on public.gate_admins to service_role;
grant select, insert, update on public.gate_access_pilot to service_role;
-- The owner explicitly authorized reuse of the only Mini Market admin account.
do $$
begin
  if (select count(*) from public.market_admins) <> 1 then
    raise exception 'Expected exactly one Mini Market admin';
  end if;
  insert into public.gate_admins(user_id) select user_id from public.market_admins;
end $$;
commit;
