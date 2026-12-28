-- SONIQ: allow administrators to review artist applications and grant upload access.
-- Run this once in Supabase Dashboard > SQL Editor.
-- The SECURITY DEFINER helper avoids recursive RLS checks on profiles.

create or replace function public.is_soniq_admin()
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (
    select 1
    from public.profiles
    where id = auth.uid()
      and role = 'admin'
  );
$$;

revoke all on function public.is_soniq_admin() from public;
grant execute on function public.is_soniq_admin() to authenticated;

drop policy if exists "Admins can read artist applications" on public.artist_applications;
create policy "Admins can read artist applications"
on public.artist_applications
for select to authenticated
using (public.is_soniq_admin());

drop policy if exists "Admins can review artist applications" on public.artist_applications;
create policy "Admins can review artist applications"
on public.artist_applications
for update to authenticated
using (public.is_soniq_admin())
with check (
  public.is_soniq_admin()
  and status in ('pending', 'approved', 'rejected')
);

drop policy if exists "Admins can read profiles" on public.profiles;
create policy "Admins can read profiles"
on public.profiles
for select to authenticated
using (public.is_soniq_admin());

drop policy if exists "Admins can grant artist access" on public.profiles;
create policy "Admins can grant artist access"
on public.profiles
for update to authenticated
using (public.is_soniq_admin())
with check (public.is_soniq_admin());
