-- SONIQ artist approval and upload security
-- Run in Supabase SQL Editor after the initial schema.
-- After reviewing an application, approve an artist manually with:
-- update public.profiles set role = 'artist' where id = '<AUTH_USER_UUID>';

-- Users must not be able to create or promote their own profiles.
drop policy if exists "Profiles insertable by owner" on public.profiles;
drop policy if exists "Profiles updateable by owner" on public.profiles;

-- Only approved artists may upload or submit tracks.
create or replace function public.soniq_is_approved_artist(p_user_id uuid)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1
    from public.profiles p
    where p.id = p_user_id
      and p.role = 'artist'
  );
$$;

revoke all on function public.soniq_is_approved_artist(uuid) from public;
grant execute on function public.soniq_is_approved_artist(uuid) to authenticated;

drop policy if exists "Artists can submit tracks" on public.tracks;
create policy "Approved artists can submit tracks" on public.tracks
for insert to authenticated
with check (
  auth.uid() = artist_id
  and public.soniq_is_approved_artist(auth.uid())
  and status = 'pending'
  and rights_confirmed = true
);

drop policy if exists "Artists can edit pending tracks" on public.tracks;
create policy "Approved artists can edit pending tracks" on public.tracks
for update to authenticated
using (
  auth.uid() = artist_id
  and public.soniq_is_approved_artist(auth.uid())
  and status = 'pending'
)
with check (
  auth.uid() = artist_id
  and public.soniq_is_approved_artist(auth.uid())
  and status = 'pending'
);

drop policy if exists "Artists upload audio to own folder" on storage.objects;
create policy "Approved artists upload audio to own folder" on storage.objects
for insert to authenticated
with check (
  bucket_id = 'soniq-audio'
  and (storage.foldername(name))[1] = auth.uid()::text
  and public.soniq_is_approved_artist(auth.uid())
);

drop policy if exists "Artists upload covers to own folder" on storage.objects;
create policy "Approved artists upload covers to own folder" on storage.objects
for insert to authenticated
with check (
  bucket_id = 'soniq-covers'
  and (storage.foldername(name))[1] = auth.uid()::text
  and public.soniq_is_approved_artist(auth.uid())
);

drop policy if exists "Artists update own covers" on storage.objects;
create policy "Approved artists update own covers" on storage.objects
for update to authenticated
using (
  bucket_id = 'soniq-covers'
  and (storage.foldername(name))[1] = auth.uid()::text
  and public.soniq_is_approved_artist(auth.uid())
)
with check (
  bucket_id = 'soniq-covers'
  and (storage.foldername(name))[1] = auth.uid()::text
  and public.soniq_is_approved_artist(auth.uid())
);
