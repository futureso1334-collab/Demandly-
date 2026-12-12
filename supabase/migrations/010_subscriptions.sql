create table if not exists public.subscriptions (
  user_id uuid primary key references public.profiles(id) on delete cascade,
  subscription_id text not null unique,
  short_url text not null,
  status text not null
);
alter table public.subscriptions enable row level security; -- server only
