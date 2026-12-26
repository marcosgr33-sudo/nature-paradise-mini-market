begin;
alter table public.gate_access_pilot add column archived_at timestamptz;
alter table public.gate_access_pilot add constraint gate_archived_requires_revocation check (archived_at is null or revoked_at is not null);
commit;
