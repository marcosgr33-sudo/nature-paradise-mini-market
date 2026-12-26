-- First names alone are not necessarily unique. Allow the same name in another room.
-- Preserve the previous non-revoked uniqueness guard with room included.
begin;
create unique index gate_access_pilot_guest_room_date on public.gate_access_pilot(lower(reservation), lower(room), valid_from) where revoked_at is null;
drop index public.gate_access_pilot_reference_date;
commit;
