-- SONIQ initial database schema
-- Run this entire file in Supabase Dashboard > SQL Editor > New query.
-- Audio files are private; do not expose service-role keys in the browser.

create extension if not exists pgcrypto;

create table if not exists public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  display_name text,
  email text,
  role text not null default 'listener' check (role in ('listener','artist')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.artist_applications (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  stage_name text not null,
  contact_email text not null,
  bio text,
  status text not null default 'pending' check (status in ('pending','approved','rejected')),
  created_at timestamptz not null default now()
);

create table if not exists public.tracks (
  id uuid primary key default gen_random_uuid(),
  artist_id uuid not null references public.profiles(id) on delete cascade,
  title text not null,
  genre text,
  description text,
  audio_path text,
  cover_path text,
  duration_seconds integer check (duration_seconds is null or duration_seconds > 0),
  price_ugx integer not null default 0 check (price_ugx >= 0),
  status text not null default 'pending' check (status in ('pending','published','rejected')),
  rights_confirmed boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.purchases (
  id uuid primary key default gen_random_uuid(),
  buyer_id uuid not null references public.profiles(id) on delete cascade,
  track_id uuid not null references public.tracks(id) on delete restrict,
  amount_ugx integer not null check (amount_ugx >= 0),
  payment_provider text,
  provider_reference text unique,
  payment_status text not null default 'pending' check (payment_status in ('pending','paid','failed','refunded')),
  created_at timestamptz not null default now(),
  unique (buyer_id, track_id, provider_reference)
);

create index if not exists tracks_status_created_idx on public.tracks(status, created_at desc);
create index if not exists tracks_artist_idx on public.tracks(artist_id);
create index if not exists purchases_buyer_idx on public.purchases(buyer_id);

alter table public.profiles enable row level security;
alter table public.artist_applications enable row level security;
alter table public.tracks enable row level security;
alter table public.purchases enable row level security;

drop policy if exists "Profiles readable by owner" on public.profiles;
create policy "Profiles readable by owner" on public.profiles
for select to authenticated using (auth.uid() = id);

drop policy if exists "Profiles insertable by owner" on public.profiles;
create policy "Profiles insertable by owner" on public.profiles
for insert to authenticated with check (auth.uid() = id);

drop policy if exists "Profiles updateable by owner" on public.profiles;
create policy "Profiles updateable by owner" on public.profiles
for update to authenticated using (auth.uid() = id) with check (auth.uid() = id and role = (select p.role from public.profiles p where p.id = auth.uid()));

drop policy if exists "Applications readable by applicant" on public.artist_applications;
create policy "Applications readable by applicant" on public.artist_applications
for select to authenticated using (auth.uid() = user_id);

drop policy if exists "Applications submitted by applicant" on public.artist_applications;
create policy "Applications submitted by applicant" on public.artist_applications
for insert to authenticated with check (auth.uid() = user_id and status = 'pending');

drop policy if exists "Published tracks are public" on public.tracks;
create policy "Published tracks are public" on public.tracks
for select to anon, authenticated using (status = 'published');

drop policy if exists "Artists can view their tracks" on public.tracks;
create policy "Artists can view their tracks" on public.tracks
for select to authenticated using (auth.uid() = artist_id);

drop policy if exists "Artists can submit tracks" on public.tracks;
create policy "Artists can submit tracks" on public.tracks
for insert to authenticated with check (
  auth.uid() = artist_id and status = 'pending' and rights_confirmed = true
);

drop policy if exists "Artists can edit pending tracks" on public.tracks;
create policy "Artists can edit pending tracks" on public.tracks
for update to authenticated using (auth.uid() = artist_id and status = 'pending')
with check (auth.uid() = artist_id and status = 'pending');

drop policy if exists "Buyers can view their purchases" on public.purchases;
create policy "Buyers can view their purchases" on public.purchases
for select to authenticated using (auth.uid() = buyer_id);

-- Purchases are intentionally not insertable from the browser.
-- A trusted server/payment webhook must create and mark purchases as paid.

-- Private bucket for audio. Signed download URLs should only be issued by a trusted server
-- after verifying a paid purchase or other approved access.
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('soniq-audio', 'soniq-audio', false, 52428800,
        array['audio/mpeg','audio/mp4','audio/aac','audio/wav','audio/ogg','audio/flac'])
on conflict (id) do nothing;

-- Public bucket for cover artwork only.
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('soniq-covers', 'soniq-covers', true, 5242880,
        array['image/jpeg','image/png','image/webp'])
on conflict (id) do nothing;

drop policy if exists "Artists upload audio to own folder" on storage.objects;
create policy "Artists upload audio to own folder" on storage.objects
for insert to authenticated with check (
  bucket_id = 'soniq-audio' and (storage.foldername(name))[1] = auth.uid()::text
);

drop policy if exists "Artists view own audio" on storage.objects;
create policy "Artists view own audio" on storage.objects
for select to authenticated using (
  bucket_id = 'soniq-audio' and (storage.foldername(name))[1] = auth.uid()::text
);

drop policy if exists "Artists upload covers to own folder" on storage.objects;
create policy "Artists upload covers to own folder" on storage.objects
for insert to authenticated with check (
  bucket_id = 'soniq-covers' and (storage.foldername(name))[1] = auth.uid()::text
);

drop policy if exists "Artists update own covers" on storage.objects;
create policy "Artists update own covers" on storage.objects
for update to authenticated using (
  bucket_id = 'soniq-covers' and (storage.foldername(name))[1] = auth.uid()::text
) with check (
  bucket_id = 'soniq-covers' and (storage.foldername(name))[1] = auth.uid()::text
);

-- No public audio read policy is created.
