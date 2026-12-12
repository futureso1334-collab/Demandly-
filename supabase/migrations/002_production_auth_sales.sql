-- Production hardening migration. Safe to apply after 001_initial_schema.sql.
-- No existing business records are deleted. Review policies before deployment.

-- Never allow users to self-assign a privileged role or mutate the role column.
drop policy if exists "profile self update" on public.profiles;
create policy "profile self update safe fields" on public.profiles
for update using (id = auth.uid())
with check (id = auth.uid() and role = (select p.role from public.profiles p where p.id = auth.uid()));

-- Role cannot be provided by a client-created retailer/brand record. Profiles are created
-- from auth.users by an operator-controlled onboarding flow (service-only in deployment).
drop policy if exists "retailer self insert" on public.retailers;
drop policy if exists "brand self insert" on public.brands;

-- Remove client-controlled direct sales and transaction creation.
drop policy if exists "sales retailer insert" on public.sales;
drop policy if exists "transactions admin insert" on public.transactions;

alter table public.sales add column if not exists idempotency_key text;
drop index if exists public.sales_idempotency_key_unique;
create unique index if not exists sales_retailer_idempotency_key_unique
  on public.sales(retailer_id, idempotency_key) where idempotency_key is not null;

create table if not exists public.sale_idempotency (
  id uuid primary key default gen_random_uuid(),
  retailer_id uuid not null references public.retailers(id),
  idempotency_key text not null,
  sale_id uuid references public.sales(id),
  created_at timestamptz not null default now(),
  unique(retailer_id, idempotency_key)
);
alter table public.sale_idempotency enable row level security;
-- No direct client policies. Only the SECURITY DEFINER function below may mutate this table.

create or replace function public.record_sale(
  p_stock_id uuid,
  p_quantity integer,
  p_idempotency_key text
) returns jsonb
language plpgsql
security definer
set search_path = public, pg_temp
as $$
declare
  v_uid uuid := auth.uid();
  v_retailer_id uuid;
  v_stock public.stock%rowtype;
  v_batch public.batches%rowtype;
  v_product public.products%rowtype;
  v_sale_id uuid;
  v_total numeric(12,2);
  v_margin numeric(12,2);
  v_fee numeric(12,2);
  v_brand_revenue numeric(12,2);
  v_fee_percent numeric(5,2);
begin
  if v_uid is null then raise exception 'Authentication required'; end if;
  if p_quantity is null or p_quantity < 1 or p_quantity > 10000 then raise exception 'Quantity is invalid'; end if;
  if p_idempotency_key is null or length(p_idempotency_key) < 16 or length(p_idempotency_key) > 128 then raise exception 'Idempotency key is invalid'; end if;

  select id into v_retailer_id from public.retailers where user_id = v_uid;
  if v_retailer_id is null then raise exception 'Retailer profile not found'; end if;

  -- Serialize duplicate requests and return the original sale if already processed.
  perform pg_advisory_xact_lock(hashtextextended(v_retailer_id::text || ':' || p_idempotency_key, 0));
  select sale_id into v_sale_id from public.sale_idempotency
    where retailer_id = v_retailer_id and idempotency_key = p_idempotency_key;
  if v_sale_id is not null then
    return (select to_jsonb(s) from public.sales s where s.id = v_sale_id);
  end if;

  select * into v_stock from public.stock
    where id = p_stock_id and retailer_id = v_retailer_id
    for update;
  if not found then raise exception 'Stock item not found for this retailer'; end if;
  if v_stock.status <> 'available' then raise exception 'Stock is not available for sale'; end if;
  if v_stock.quantity < p_quantity then raise exception 'Insufficient stock'; end if;

  select * into v_batch from public.batches where id = v_stock.batch_id;
  select * into v_product from public.products where id = v_batch.product_id;
  if v_product.id is null then raise exception 'Product not found'; end if;
  if v_batch.expiry_date is not null and v_batch.expiry_date < current_date then raise exception 'Expired stock cannot be sold'; end if;

  select nullif(value->>'percent','')::numeric into v_fee_percent
    from public.settings where key = 'platform_fee_percent';
  if v_fee_percent is null or v_fee_percent < 0 or v_fee_percent > 25 then
    raise exception 'Platform fee rate is not configured or is outside the permitted range';
  end if;

  v_total := round(v_product.mrp * p_quantity, 2);
  v_margin := round(v_total * v_product.retailer_margin / 100, 2);
  v_fee := round(v_total * v_fee_percent / 100, 2);
  v_brand_revenue := v_total - v_margin - v_fee;

  update public.stock set quantity = quantity - p_quantity,
    status = case when quantity - p_quantity = 0 then 'depleted' else status end
    where id = p_stock_id;
  insert into public.sales(stock_id, retailer_id, quantity, sale_price, retailer_margin,
    brand_revenue, platform_fee, idempotency_key)
  values(p_stock_id, v_retailer_id, p_quantity, v_total, v_margin, v_brand_revenue, v_fee, p_idempotency_key)
  returning id into v_sale_id;
  insert into public.sale_idempotency(retailer_id, idempotency_key, sale_id)
    values(v_retailer_id, p_idempotency_key, v_sale_id);
  -- Financial entries are immutable ledger rows; settlement remains pending until a real provider confirms.
  insert into public.transactions(user_id, type, amount, status, reference_id)
    values(v_uid, 'retailer_margin', v_margin, 'pending', v_sale_id);
  return (select to_jsonb(s) from public.sales s where s.id = v_sale_id);
end;
$$;
revoke all on function public.record_sale(uuid, integer, text) from public;
grant execute on function public.record_sale(uuid, integer, text) to authenticated;

-- Protect financial ledger from updates/deletes by authenticated clients.
create or replace function public.reject_ledger_mutation()
returns trigger language plpgsql as $$
begin raise exception 'Financial ledger entries are immutable'; end;
$$;
drop trigger if exists transactions_immutable on public.transactions;
create trigger transactions_immutable before update or delete on public.transactions
for each row execute function public.reject_ledger_mutation();

-- Audit record for privileged changes and important financial events.
create table if not exists public.audit_logs (
  id uuid primary key default gen_random_uuid(),
  actor_id uuid references auth.users(id),
  action text not null,
  entity_table text not null,
  entity_id uuid,
  metadata jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now()
);
alter table public.audit_logs enable row level security;
drop policy if exists "audit admin read" on public.audit_logs;
create policy "audit admin read" on public.audit_logs for select using (public.current_role() = 'admin');


-- Every new authenticated identity receives a minimal retailer-level profile.
-- This trigger ignores user-supplied role metadata; only retailer role can be self-created.
create or replace function public.handle_new_auth_user()
returns trigger
language plpgsql
security definer
set search_path = public, pg_temp
as $$
begin
  insert into public.profiles(id, role, name, phone, email)
  values (
    new.id,
    'retailer',
    coalesce(nullif(trim(new.raw_user_meta_data->>'full_name'), ''), nullif(new.email, ''), new.phone, 'Demandly user'),
    new.phone,
    new.email
  )
  on conflict (id) do nothing;
  return new;
end;
$$;
drop trigger if exists on_auth_user_created_demandly on auth.users;
create trigger on_auth_user_created_demandly
after insert on auth.users
for each row execute function public.handle_new_auth_user();

-- A profile role can only be changed by trusted database operators (service role / SQL admin).
create or replace function public.protect_profile_role()
returns trigger language plpgsql as $$
begin
  if new.role is distinct from old.role and current_user not in ('postgres', 'supabase_admin', 'service_role') then
    raise exception 'Profile role cannot be modified by the account owner';
  end if;
  return new;
end;
$$;
drop trigger if exists protect_profile_role on public.profiles;
create trigger protect_profile_role before update on public.profiles
for each row execute function public.protect_profile_role();

-- Minimal persistent orders table; order transitions remain limited to admin/back office.
create table if not exists public.orders (
  id uuid primary key default gen_random_uuid(),
  buyer_id uuid not null references auth.users(id),
  status text not null default 'submitted' check(status in ('submitted','accepted','dispatched','delivered','cancelled','returned')),
  items jsonb not null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
alter table public.orders enable row level security;
drop policy if exists "orders own or admin read" on public.orders;
create policy "orders own or admin read" on public.orders for select
using (buyer_id = auth.uid() or public.current_role() = 'admin');
drop policy if exists "orders owner create" on public.orders;
create policy "orders owner create" on public.orders for insert
with check (buyer_id = auth.uid() and public.current_role() in ('retailer','brand'));
drop policy if exists "orders admin update" on public.orders;
create policy "orders admin update" on public.orders for update
using (public.current_role() = 'admin') with check (public.current_role() = 'admin');

-- Reallocations are read-only for involved retailers; only admins may manage them.
alter table public.reallocations enable row level security;
drop policy if exists "reallocations involved or admin" on public.reallocations;
create policy "reallocations involved or admin" on public.reallocations for select
using(from_retailer_id=public.current_retailer_id() or to_retailer_id=public.current_retailer_id() or public.current_role()='admin');
drop policy if exists "reallocations admin manage" on public.reallocations;
create policy "reallocations admin manage" on public.reallocations for all
using(public.current_role()='admin') with check(public.current_role()='admin');

-- Re-assert strict RLS for settlement-ledger access: users can read their own entries only.
drop policy if exists "transactions own or admin" on public.transactions;
create policy "transactions own or admin" on public.transactions for select
using (user_id = auth.uid() or public.current_role() = 'admin');

-- Restrict profile creation and retailer/brand inserts to trusted flows.
-- Admins provision verified retailer/brand entities using authenticated server operations with a
-- privileged server-only credential (never available to browser code).
drop policy if exists "retailer own update" on public.retailers;
drop policy if exists "brand own update" on public.brands;

create index if not exists orders_buyer_created_idx on public.orders(buyer_id, created_at desc);
create index if not exists sale_idempotency_created_idx on public.sale_idempotency(created_at desc);


-- Persistent settlements and support tickets used by the application API.
create table if not exists public.settlements (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id),
  amount numeric(14,2) not null check(amount > 0),
  status text not null default 'requested' check(status in ('requested','pending','processing','paid','failed','cancelled')),
  provider_reference text,
  requested_at timestamptz not null default now(),
  processed_at timestamptz
);
alter table public.settlements enable row level security;
drop policy if exists "settlements own read" on public.settlements;
create policy "settlements own read" on public.settlements for select
using(user_id = auth.uid() or public.current_role() = 'admin');
drop policy if exists "settlements own request" on public.settlements;
create policy "settlements own request" on public.settlements for insert
with check(user_id = auth.uid() and public.current_role() in ('retailer','brand'));
drop policy if exists "settlements admin update" on public.settlements;
create policy "settlements admin update" on public.settlements for update
using(public.current_role() = 'admin') with check(public.current_role() = 'admin');

create table if not exists public.support_tickets (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id),
  subject text not null check(length(subject) between 3 and 150),
  message text not null check(length(message) between 10 and 5000),
  status text not null default 'open' check(status in ('open','in_progress','resolved','closed')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
alter table public.support_tickets enable row level security;
drop policy if exists "support own read" on public.support_tickets;
create policy "support own read" on public.support_tickets for select using(user_id = auth.uid() or public.current_role() = 'admin');
drop policy if exists "support own create" on public.support_tickets;
create policy "support own create" on public.support_tickets for insert with check(user_id = auth.uid());


-- Revoke direct client updates to profile/business records until field-specific update RPCs exist.
-- This prevents a retailer from changing their own trust score/status/stock cap and a brand
-- from self-editing verification status. Admin workflows remain server controlled.
drop policy if exists "profile self update safe fields" on public.profiles;
drop policy if exists "retailer own update safe" on public.retailers;
drop policy if exists "brand own update safe" on public.brands;
drop policy if exists "batch visible through product" on public.batches;
create policy "batch visible by ownership" on public.batches for select using (
  public.current_role() = 'admin'
  or exists(select 1 from public.products p where p.id = product_id and p.brand_id = public.current_brand_id())
  or exists(select 1 from public.stock s where s.batch_id = public.batches.id and s.retailer_id = public.current_retailer_id())
);

-- Authenticated administrators may write audit events for actions they initiate.
drop policy if exists "audit admin insert" on public.audit_logs;
create policy "audit admin insert" on public.audit_logs for insert
with check (actor_id = auth.uid() and public.current_role() = 'admin');

-- Explicit administrator management policies for retailer and brand records.
drop policy if exists "retailers admin manage" on public.retailers;
create policy "retailers admin manage" on public.retailers for all
using (public.current_role() = 'admin') with check (public.current_role() = 'admin');
drop policy if exists "brands admin manage" on public.brands;
create policy "brands admin manage" on public.brands for all
using (public.current_role() = 'admin') with check (public.current_role() = 'admin');
