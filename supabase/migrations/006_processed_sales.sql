create table if not exists public.processed_sales (
  sale_id uuid primary key references public.sales(id),
  claimed_at timestamptz,
  delivered_at timestamptz
);
-- RLS on with no policies: only the server's service role can access it.
alter table public.processed_sales enable row level security;
