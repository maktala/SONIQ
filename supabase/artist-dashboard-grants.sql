-- SONIQ artist dashboard table privileges.
-- RLS policies remain responsible for deciding which rows artists can access.

grant usage on schema public to authenticated;
grant select on table public.profiles to authenticated;
grant select, insert, update on table public.tracks to authenticated;
grant select on table public.tracks to anon;

-- Supabase Storage applies its own row-level security policies to storage.objects.
