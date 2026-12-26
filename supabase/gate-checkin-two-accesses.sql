-- Add two-use access to the dry-run pilot; previously issued links keep their one-use limit.
begin;
alter table public.gate_access_pilot
  add column max_uses smallint not null default 1,
  add column uses_count smallint not null default 0,
  add column last_claim_at timestamptz;
update public.gate_access_pilot set uses_count=1, last_claim_at=claimed_at where claimed_at is not null;
alter table public.gate_access_pilot
  add constraint gate_access_pilot_uses_valid check (max_uses in (1,2) and uses_count between 0 and max_uses),
  add constraint gate_access_pilot_claim_times_valid check (
    (uses_count=0 and claimed_at is null and last_claim_at is null) or
    (uses_count>0 and claimed_at is not null and last_claim_at is not null and last_claim_at>=claimed_at)
  );
-- The same reference may return on another arrival date; no duplicate active link for a given date.
create unique index gate_access_pilot_reference_date on public.gate_access_pilot(lower(reservation),valid_from) where revoked_at is null;
drop index public.gate_access_pilot_one_reference;
commit;
