create table if not exists public.payout_accounts (
  user_id uuid primary key references public.profiles(id) on delete cascade,
  fund_account_id text not null
);
-- Server (service role) access only.
alter table public.payout_accounts enable row level security;
