-- SONIQ admin review permissions
-- Run this in Supabase Dashboard > SQL Editor after the existing SONIQ schema/security scripts.
-- Promote the trusted admin account manually using its auth.users UUID:
-- update public.profiles set role = 'admin' where id = 'YOUR-AUTH-USER-UUID';

alter table public.profiles drop constraint if exists profiles_role_check;
alter table public.profiles add constraint profiles_role_check
  check (role in ('listener', 'artist', 'admin'));

alter table public.tracks add column if not exists review_note text;

create or replace function public.soniq_is_admin(p_user_id uuid)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1 from public.profiles p
    where p.id = p_user_id and p.role = 'admin'
  );
$$;

revoke all on function public.soniq_is_admin(uuid) from public;
grant execute on function public.soniq_is_admin(uuid) to authenticated;

drop policy if exists "Admins can view all profiles" on public.profiles;
create policy "Admins can view all profiles" on public.profiles
for select to authenticated
using (public.soniq_is_admin(auth.uid()));

drop policy if exists "Admins can view all tracks" on public.tracks;
create policy "Admins can view all tracks" on public.tracks
for select to authenticated
using (public.soniq_is_admin(auth.uid()));

drop policy if exists "Admins can review tracks" on public.tracks;
create policy "Admins can review tracks" on public.tracks
for update to authenticated
using (public.soniq_is_admin(auth.uid()))
with check (public.soniq_is_admin(auth.uid()));

drop policy if exists "Admins can listen to submitted audio" on storage.objects;
create policy "Admins can listen to submitted audio" on storage.objects
for select to authenticated
using (
  bucket_id = 'soniq-audio'
  and public.soniq_is_admin(auth.uid())
);
