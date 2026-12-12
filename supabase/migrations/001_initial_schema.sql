create extension if not exists pgcrypto;
create type public.app_role as enum ('retailer','brand','admin','delivery_partner');
create type public.record_status as enum ('active','pending','suspended','open','investigating','resolved');
create table public.profiles (
 id uuid primary key references auth.users(id) on delete cascade, role public.app_role not null default 'retailer',
 name text not null, phone text unique, email text unique, created_at timestamptz not null default now()
);
create table public.retailers (
 id uuid primary key default gen_random_uuid(), user_id uuid not null unique references public.profiles(id) on delete cascade,
 shop_name text not null, owner_name text not null, address text not null, pincode text not null,
 category text, photo_url text, trust_score numeric(5,2) not null default 50 check(trust_score between 0 and 100),
 stock_limit integer not null default 200, status public.record_status not null default 'pending'
);
create table public.brands (
 id uuid primary key default gen_random_uuid(), user_id uuid not null unique references public.profiles(id) on delete cascade,
 company_name text not null, gst text, category text, logo_url text, status public.record_status not null default 'pending'
);
create table public.products (
 id uuid primary key default gen_random_uuid(), brand_id uuid not null references public.brands(id) on delete cascade,
 name text not null, category text, mrp numeric(12,2) not null check(mrp>=0), retailer_margin numeric(5,2) not null default 0 check(retailer_margin between 0 and 100),
 image_url text, shelf_life_days integer, created_at timestamptz not null default now()
);
create table public.batches (
 id uuid primary key default gen_random_uuid(), product_id uuid not null references public.products(id),
 batch_number text not null, manufacturing_date date, expiry_date date, quantity integer not null default 0 check(quantity>=0),
 unique(product_id,batch_number)
);
create table public.stock (
 id uuid primary key default gen_random_uuid(), batch_id uuid not null references public.batches(id),
 retailer_id uuid references public.retailers(id), hub_id text, quantity integer not null default 0 check(quantity>=0),
 received_at timestamptz not null default now(), status text not null default 'available'
);
create table public.sales (
 id uuid primary key default gen_random_uuid(), stock_id uuid not null references public.stock(id),
 retailer_id uuid not null references public.retailers(id), quantity integer not null check(quantity>0),
 sale_price numeric(12,2) not null, retailer_margin numeric(12,2) not null default 0,
 brand_revenue numeric(12,2) not null default 0, platform_fee numeric(12,2) not null default 0,
 sold_at timestamptz not null default now(), sync_status text not null default 'synced'
);
create table public.transactions (
 id uuid primary key default gen_random_uuid(), user_id uuid not null references public.profiles(id),
 type text not null, amount numeric(12,2) not null, status text not null default 'pending',
 reference_id uuid, created_at timestamptz not null default now()
);
create table public.trust_scores (
 id uuid primary key default gen_random_uuid(), retailer_id uuid not null references public.retailers(id) on delete cascade,
 scan_accuracy numeric(5,2) not null default 50, payment_score numeric(5,2) not null default 50,
 stock_health numeric(5,2) not null default 50, sales_score numeric(5,2) not null default 50,
 feedback_score numeric(5,2) not null default 50, total_score numeric(5,2) not null default 50,
 updated_at timestamptz not null default now()
);
create table public.reallocations (
 id uuid primary key default gen_random_uuid(), stock_id uuid not null references public.stock(id),
 from_retailer_id uuid references public.retailers(id), to_retailer_id uuid references public.retailers(id),
 action text not null, status text not null default 'suggested', created_at timestamptz not null default now()
);
create table public.disputes (
 id uuid primary key default gen_random_uuid(), retailer_id uuid not null references public.retailers(id),
 stock_id uuid references public.stock(id), reason text not null, photo_url text,
 status public.record_status not null default 'open', resolution text, created_at timestamptz not null default now()
);
create table public.notifications (
 id uuid primary key default gen_random_uuid(), user_id uuid not null references public.profiles(id) on delete cascade,
 title text not null, message text not null, read boolean not null default false, created_at timestamptz not null default now()
);
create table public.settings (
 id uuid primary key default gen_random_uuid(), key text not null unique, value jsonb not null default '{}'::jsonb
);
create index on public.stock(retailer_id); create index on public.sales(retailer_id,sold_at desc);
create index on public.products(brand_id); create index on public.disputes(status);
create or replace function public.current_role() returns public.app_role language sql stable security definer set search_path=public as $$
 select role from public.profiles where id=auth.uid()
$$;
create or replace function public.current_retailer_id() returns uuid language sql stable security definer set search_path=public as $$
 select id from public.retailers where user_id=auth.uid()
$$;
create or replace function public.current_brand_id() returns uuid language sql stable security definer set search_path=public as $$
 select id from public.brands where user_id=auth.uid()
$$;
alter table public.profiles enable row level security;
alter table public.retailers enable row level security;
alter table public.brands enable row level security;
alter table public.products enable row level security;
alter table public.batches enable row level security;
alter table public.stock enable row level security;
alter table public.sales enable row level security;
alter table public.transactions enable row level security;
alter table public.trust_scores enable row level security;
alter table public.reallocations enable row level security;
alter table public.disputes enable row level security;
alter table public.notifications enable row level security;
alter table public.settings enable row level security;
create policy "profiles self or admin" on public.profiles for select using(id=auth.uid() or public.current_role()='admin');
create policy "profile self update" on public.profiles for update using(id=auth.uid()) with check(id=auth.uid());
create policy "retailer own or admin" on public.retailers for select using(user_id=auth.uid() or public.current_role()='admin');
create policy "retailer self insert" on public.retailers for insert with check(user_id=auth.uid());
create policy "retailer own update" on public.retailers for update using(user_id=auth.uid() or public.current_role()='admin');
create policy "brand own or admin" on public.brands for select using(user_id=auth.uid() or public.current_role()='admin');
create policy "brand self insert" on public.brands for insert with check(user_id=auth.uid());
create policy "brand scoped products" on public.products for select using(brand_id=public.current_brand_id() or public.current_role() in ('retailer','admin'));
create policy "brand manage products" on public.products for all using(brand_id=public.current_brand_id() or public.current_role()='admin') with check(brand_id=public.current_brand_id() or public.current_role()='admin');
create policy "batch visible through product" on public.batches for select using(exists(select 1 from public.products p where p.id=product_id and (p.brand_id=public.current_brand_id() or public.current_role() in ('retailer','admin'))));
create policy "batch brand manage" on public.batches for all using(exists(select 1 from public.products p where p.id=product_id and (p.brand_id=public.current_brand_id() or public.current_role()='admin'))) with check(exists(select 1 from public.products p where p.id=product_id and (p.brand_id=public.current_brand_id() or public.current_role()='admin')));
create policy "stock retailer brand admin read" on public.stock for select using(retailer_id=public.current_retailer_id() or public.current_role()='admin' or exists(select 1 from public.batches b join public.products p on p.id=b.product_id where b.id=batch_id and p.brand_id=public.current_brand_id()));
create policy "stock admin manage" on public.stock for all using(public.current_role()='admin') with check(public.current_role()='admin');
create policy "sales retailer brand admin read" on public.sales for select using(retailer_id=public.current_retailer_id() or public.current_role()='admin' or exists(select 1 from public.stock s join public.batches b on b.id=s.batch_id join public.products p on p.id=b.product_id where s.id=stock_id and p.brand_id=public.current_brand_id()));
create policy "sales retailer insert" on public.sales for insert with check(retailer_id=public.current_retailer_id());
create policy "transactions own or admin" on public.transactions for select using(user_id=auth.uid() or public.current_role()='admin');
create policy "transactions admin insert" on public.transactions for insert with check(public.current_role()='admin');
create policy "trust retailer or admin" on public.trust_scores for select using(retailer_id=public.current_retailer_id() or public.current_role()='admin');
create policy "trust admin manage" on public.trust_scores for all using(public.current_role()='admin') with check(public.current_role()='admin');
create policy "reallocations involved or admin" on public.reallocations for select using(from_retailer_id=public.current_retailer_id() or to_retailer_id=public.current_retailer_id() or public.current_role()='admin');
create policy "reallocations admin manage" on public.reallocations for all using(public.current_role()='admin') with check(public.current_role()='admin');
create policy "disputes own or admin" on public.disputes for select using(retailer_id=public.current_retailer_id() or public.current_role()='admin');
create policy "disputes retailer create" on public.disputes for insert with check(retailer_id=public.current_retailer_id());
create policy "disputes admin resolve" on public.disputes for update using(public.current_role()='admin') with check(public.current_role()='admin');
create policy "notifications own or admin" on public.notifications for select using(user_id=auth.uid() or public.current_role()='admin');
create policy "notifications own update" on public.notifications for update using(user_id=auth.uid());
create policy "settings admin only" on public.settings for all using(public.current_role()='admin') with check(public.current_role()='admin');
