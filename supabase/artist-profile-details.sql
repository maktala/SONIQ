-- SONIQ artist profile photos, banners and biographies
create table if not exists public.artist_profile_details (
  artist_id uuid primary key references public.profiles(id) on delete cascade,
  bio text not null default '' check (char_length(bio) <= 500),
  avatar_url text,
  banner_url text,
  updated_at timestamptz not null default now()
);

alter table public.artist_profile_details enable row level security;
drop policy if exists "Public can view artist profile details" on public.artist_profile_details;
create policy "Public can view artist profile details" on public.artist_profile_details
for select to anon, authenticated using (
  exists (select 1 from public.profiles p where p.id = artist_id and p.role = 'artist')
);
drop policy if exists "Artists manage own profile details" on public.artist_profile_details;
create policy "Artists manage own profile details" on public.artist_profile_details
for all to authenticated using (auth.uid() = artist_id)
with check (auth.uid() = artist_id and exists (
  select 1 from public.profiles p where p.id = artist_id and p.role = 'artist'
));
grant select on public.artist_profile_details to anon, authenticated;
grant insert, update, delete on public.artist_profile_details to authenticated;

create or replace view public.artist_public_profiles
with (security_barrier = true)
as
select p.id,
       coalesce(nullif(trim(p.display_name), ''), 'SONIQ Artist') as display_name,
       count(distinct f.follower_id)::integer as follower_count,
       coalesce(d.bio, '') as bio,
       d.avatar_url,
       d.banner_url as cover_url
from public.profiles p
left join public.artist_follows f on f.artist_id = p.id
left join public.artist_profile_details d on d.artist_id = p.id
where p.role = 'artist'
group by p.id, p.display_name, d.bio, d.avatar_url, d.banner_url;
grant select on public.artist_public_profiles to anon, authenticated;

insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('soniq-artist-profiles', 'soniq-artist-profiles', true, 5242880,
        array['image/jpeg','image/png','image/webp'])
on conflict (id) do nothing;

drop policy if exists "Public can view artist profile images" on storage.objects;
create policy "Public can view artist profile images" on storage.objects
for select to anon, authenticated using (bucket_id = 'soniq-artist-profiles');
drop policy if exists "Artists upload own profile images" on storage.objects;
create policy "Artists upload own profile images" on storage.objects
for insert to authenticated with check (
  bucket_id = 'soniq-artist-profiles'
  and (storage.foldername(name))[1] = auth.uid()::text
);
