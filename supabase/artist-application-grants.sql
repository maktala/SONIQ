-- SONIQ: grant authenticated users the table privileges needed to submit and view their own artist applications.
-- Row-level security remains enabled and the existing applicant policies still restrict each row to its owner.

grant usage on schema public to authenticated;
grant select, insert on table public.artist_applications to authenticated;
