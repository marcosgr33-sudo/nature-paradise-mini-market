begin;
alter table public.gate_access_pilot add column parent_id uuid references public.gate_access_pilot(id);
alter table public.gate_access_pilot add constraint gate_checkout_parent_valid check (parent_id is null or (parent_id<>id and max_uses=1));
create unique index gate_one_checkout_per_arrival on public.gate_access_pilot(parent_id) where parent_id is not null;
alter table public.gate_attempt_events add column phase text not null default 'checkin' check (phase in ('checkin','checkout'));
commit;
