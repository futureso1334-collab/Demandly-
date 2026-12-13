-- Fix: "infinite recursion detected in policy" between stock <-> batches (and sales).
-- The stock policy read batches, and the batches policy read stock, so every
-- retailer/brand read of stock, sales and batches failed. These helpers run with
-- the owner's rights (like current_role/current_retailer_id already do), which
-- breaks the loop without exposing any extra rows to users.
-- Run after 001-010. Safe to run more than once.

create or replace function public.brand_owns_batch(p_batch uuid)
returns boolean language sql stable security definer set search_path = public, pg_temp as $$
  select exists(
    select 1 from public.batches b join public.products p on p.id = b.product_id
    where b.id = p_batch and p.brand_id = public.current_brand_id())
$$;

create or replace function public.retailer_has_batch(p_batch uuid)
returns boolean language sql stable security definer set search_path = public, pg_temp as $$
  select exists(
    select 1 from public.stock s
    where s.batch_id = p_batch and s.retailer_id = public.current_retailer_id())
$$;

create or replace function public.brand_owns_stock(p_stock uuid)
returns boolean language sql stable security definer set search_path = public, pg_temp as $$
  select exists(
    select 1 from public.stock s
    join public.batches b on b.id = s.batch_id
    join public.products p on p.id = b.product_id
    where s.id = p_stock and p.brand_id = public.current_brand_id())
$$;

revoke all on function public.brand_owns_batch(uuid), public.retailer_has_batch(uuid), public.brand_owns_stock(uuid) from public, anon;
grant execute on function public.brand_owns_batch(uuid), public.retailer_has_batch(uuid), public.brand_owns_stock(uuid) to authenticated;

drop policy if exists "stock retailer brand admin read" on public.stock;
create policy "stock retailer brand admin read" on public.stock for select using (
  retailer_id = public.current_retailer_id()
  or public.current_role() = 'admin'
  or public.brand_owns_batch(batch_id));

drop policy if exists "sales retailer brand admin read" on public.sales;
create policy "sales retailer brand admin read" on public.sales for select using (
  retailer_id = public.current_retailer_id()
  or public.current_role() = 'admin'
  or public.brand_owns_stock(stock_id));

drop policy if exists "batch visible by ownership" on public.batches;
create policy "batch visible by ownership" on public.batches for select using (
  public.current_role() = 'admin'
  or public.brand_owns_batch(id)
  or public.retailer_has_batch(id));
