-- SONIQ growth features: play analytics and referral tracking
create table if not exists public.track_plays (
  id uuid primary key default gen_random_uuid(),
  track_id uuid not null references public.tracks(id) on delete cascade,
  user_id uuid null references auth.users(id) on delete set null,
  played_at timestamptz not null default now()
);
create index if not exists track_plays_played_at_idx on public.track_plays(played_at desc);
create index if not exists track_plays_track_id_idx on public.track_plays(track_id);
alter table public.track_plays enable row level security;
drop policy if exists "Anyone can record a play" on public.track_plays;
create policy "Anyone can record a play" on public.track_plays for insert to anon, authenticated with check (user_id is null or user_id = auth.uid());
drop policy if exists "Anyone can read play counts" on public.track_plays;
create policy "Anyone can read play counts" on public.track_plays for select to anon, authenticated using (true);

create table if not exists public.referral_events (
  id uuid primary key default gen_random_uuid(),
  referrer_id uuid not null references auth.users(id) on delete cascade,
  referred_user_id uuid not null unique references auth.users(id) on delete cascade,
  created_at timestamptz not null default now(),
  constraint referral_not_self check (referrer_id <> referred_user_id)
);
create index if not exists referral_events_referrer_idx on public.referral_events(referrer_id);
alter table public.referral_events enable row level security;
drop policy if exists "Users can record their own referral" on public.referral_events;
create policy "Users can record their own referral" on public.referral_events for insert to authenticated with check (referred_user_id = auth.uid() and referrer_id <> auth.uid());
drop policy if exists "Users can view their referral count" on public.referral_events;
create policy "Users can view their referral count" on public.referral_events for select to authenticated using (referrer_id = auth.uid());

-- Ensure Supabase client roles have table privileges in addition to RLS policies.
grant usage on schema public to anon, authenticated;
grant insert, select on table public.track_plays to anon, authenticated;
grant insert, select on table public.referral_events to authenticated;
