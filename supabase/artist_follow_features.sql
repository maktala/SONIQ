-- SONIQ artist profiles and follows
create table if not exists public.artist_follows (
  follower_id uuid not null references auth.users(id) on delete cascade,
  artist_id uuid not null references public.profiles(id) on delete cascade,
  created_at timestamptz not null default now(),
  primary key (follower_id, artist_id),
  constraint artist_follow_not_self check (follower_id <> artist_id)
);
create index if not exists artist_follows_artist_idx on public.artist_follows(artist_id);

alter table public.artist_follows enable row level security;
drop policy if exists "Users can view their own follows" on public.artist_follows;
drop policy if exists "Artists can view their followers" on public.artist_follows;
create policy "Users can view their own follows" on public.artist_follows
  for select to authenticated using (follower_id = auth.uid() or artist_id = auth.uid());
drop policy if exists "Users can follow artists" on public.artist_follows;
create policy "Users can follow artists" on public.artist_follows
  for insert to authenticated with check (
    follower_id = auth.uid()
    and artist_id <> auth.uid()
    and exists (select 1 from public.profiles p where p.id = artist_id and p.role = 'artist')
  );
drop policy if exists "Users can unfollow artists" on public.artist_follows;
create policy "Users can unfollow artists" on public.artist_follows
  for delete to authenticated using (follower_id = auth.uid());

grant usage on schema public to anon, authenticated;
grant select, insert, delete on public.artist_follows to authenticated;

-- This view exposes only public artist names and follower totals, never profile emails.
create or replace view public.artist_public_profiles
with (security_barrier = true)
as
select p.id, coalesce(nullif(trim(p.display_name), ''), 'SONIQ Artist') as display_name,
       count(f.follower_id)::integer as follower_count
from public.profiles p
left join public.artist_follows f on f.artist_id = p.id
where p.role = 'artist'
group by p.id, p.display_name;

grant select on public.artist_public_profiles to anon, authenticated;
