-- Run after 001-004.
drop trigger if exists on_auth_user_created on auth.users;
drop function if exists public.handle_new_user();

create or replace function public.handle_new_auth_user()
returns trigger language plpgsql security definer set search_path = public, pg_temp as $$
begin
  insert into public.profiles(id, role, name, phone, email)
  values (new.id, 'retailer',
    coalesce(nullif(trim(new.raw_user_meta_data->>'full_name'), ''), nullif(new.email, ''), new.phone, 'Demandly user'),
    new.phone, new.email)
  on conflict (id) do nothing;
  return new;
exception when others then
  raise warning 'profile creation failed for %: %', new.id, sqlerrm;
  return new;
end;
$$;

-- Backfill accounts that have no profile.
insert into public.profiles(id, role, name, phone, email)
select id, 'retailer', coalesce(nullif(email, ''), phone, 'Demandly user'), phone, email
from auth.users
on conflict (id) do nothing;
