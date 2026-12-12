create table if not exists public.automation_log (key text primary key, created_at timestamptz not null default now());
create table if not exists public.push_subscriptions (endpoint text primary key,
  user_id uuid not null references public.profiles(id) on delete cascade, subscription jsonb not null);
create index if not exists push_subscriptions_user on public.push_subscriptions(user_id);
alter table public.automation_log enable row level security;      -- server only
alter table public.push_subscriptions enable row level security;  -- server only

-- Stock idle for 14 days, matched to the store selling that product fastest.
create or replace function public.reallocation_candidates()
returns table(product text, from_store uuid, to_store uuid, quantity integer)
language sql security definer set search_path=public,pg_temp as $$
  select p.name, s.retailer_id, best.retailer_id, s.quantity
  from stock s join batches b on b.id=s.batch_id join products p on p.id=b.product_id
  join lateral (
    select sa.retailer_id from sales sa join stock s2 on s2.id=sa.stock_id join batches b2 on b2.id=s2.batch_id
    where b2.product_id=p.id and sa.retailer_id<>s.retailer_id and sa.sold_at>now()-interval '14 days'
    group by sa.retailer_id order by sum(sa.quantity) desc limit 1) best on true
  where s.quantity>0 and s.status='available' and s.received_at<now()-interval '14 days'
    and not exists(select 1 from sales x where x.stock_id=s.id and x.sold_at>now()-interval '14 days')
  limit 20;
$$;
revoke all on function public.reallocation_candidates() from public,anon,authenticated;
grant execute on function public.reallocation_candidates() to service_role;
