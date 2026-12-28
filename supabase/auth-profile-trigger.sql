-- SONIQ: automatically create a listener profile when a user signs up.
-- Run this once in Supabase Dashboard > SQL Editor > New query.

create or replace function public.handle_new_soniq_user()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  insert into public.profiles (id, email, display_name, role)
  values (
    new.id,
    new.email,
    coalesce(new.raw_user_meta_data ->> 'display_name', ''),
    'listener'
  )
  on conflict (id) do update
    set email = excluded.email,
        display_name = coalesce(nullif(excluded.display_name, ''), public.profiles.display_name);
  return new;
end;
$$;

drop trigger if exists on_soniq_auth_user_created on auth.users;
create trigger on_soniq_auth_user_created
after insert on auth.users
for each row execute procedure public.handle_new_soniq_user();
