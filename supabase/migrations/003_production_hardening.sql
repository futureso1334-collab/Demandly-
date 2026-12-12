-- Demandly production hardening. Apply after 001_initial_schema and 002_production_auth_sales.
-- Additive/non-destructive: preserves existing business rows and ledger history.

-- Extended business profile fields. Sensitive bank credentials are intentionally NOT stored here.
alter table public.retailers add column if not exists city text;
alter table public.retailers add column if not exists state text;
alter table public.retailers add column if not exists gstin text;
alter table public.retailers add column if not exists phone text;
alter table public.retailers add column if not exists email text;
alter table public.brands add column if not exists owner_name text;
alter table public.brands add column if not exists business_email text;
alter table public.brands add column if not exists phone text;
alter table public.brands add column if not exists address text;
alter table public.brands add column if not exists city text;
alter table public.brands add column if not exists state text;
alter table public.brands add column if not exists pincode text;
alter table public.brands add column if not exists company_details text;
alter table public.products add column if not exists barcode text;
create unique index if not exists products_barcode_unique on public.products(barcode) where barcode is not null;

-- Profile role may be selected only once as retailer/brand during authenticated onboarding.
-- Admin role remains provisioned only by a trusted database operator.
create or replace function public.protect_profile_role()
returns trigger language plpgsql set search_path=public as $$
begin
  if new.role is distinct from old.role and
     (coalesce(current_setting('app.allow_initial_role_change', true), '') <> 'on'
      or new.role not in ('retailer','brand')
      or exists(select 1 from public.retailers where user_id=old.id)
      or exists(select 1 from public.brands where user_id=old.id)) then
    raise exception 'Profile role cannot be changed for this account';
  end if;
  if new.id is distinct from old.id then raise exception 'Profile identity cannot be changed'; end if;
  if new.phone is distinct from old.phone or new.email is distinct from old.email then raise exception 'Phone and email must be changed through Supabase Auth'; end if;
  return new;
end;
$$;

create or replace function public.register_demandly_business(
  p_role public.app_role, p_name text, p_business_name text, p_address text,
  p_city text, p_state text, p_pincode text, p_gstin text default null,
  p_category text default null
) returns uuid
language plpgsql security definer set search_path=public,pg_temp as $$
declare v_user uuid:=auth.uid(); v_id uuid; v_phone text; v_email text;
begin
  if v_user is null then raise exception 'UNAUTHENTICATED'; end if;
  if p_role not in ('retailer','brand') then raise exception 'INVALID_ROLE'; end if;
  if length(trim(coalesce(p_name,'')))<2 or length(trim(coalesce(p_business_name,'')))<2 then raise exception 'INVALID_PROFILE'; end if;
  if length(trim(coalesce(p_pincode,'')))<>6 or p_pincode !~ '^[0-9]{6}$' then raise exception 'INVALID_PINCODE'; end if;
  if exists(select 1 from public.retailers where user_id=v_user) or exists(select 1 from public.brands where user_id=v_user) then raise exception 'BUSINESS_PROFILE_ALREADY_EXISTS'; end if;
  select phone,email into v_phone,v_email from auth.users where id=v_user;
  perform set_config('app.allow_initial_role_change','on',true);
  update public.profiles set role=p_role,name=trim(p_name),phone=v_phone,email=v_email where id=v_user;
  if p_role='retailer' then
    insert into public.retailers(user_id,shop_name,owner_name,address,pincode,category,status,city,state,gstin,phone,email)
    values(v_user,trim(p_business_name),trim(p_name),trim(coalesce(p_address,'')),p_pincode,p_category,'pending',p_city,p_state,nullif(trim(coalesce(p_gstin,'')),''),v_phone,v_email)
    returning id into v_id;
  else
    insert into public.brands(user_id,company_name,gst,category,status,owner_name,business_email,phone,address,city,state,pincode)
    values(v_user,trim(p_business_name),nullif(trim(coalesce(p_gstin,'')),''),p_category,'pending',trim(p_name),v_email,v_phone,trim(coalesce(p_address,'')),p_city,p_state,p_pincode)
    returning id into v_id;
  end if;
  insert into public.audit_logs(actor_id,action,entity_table,entity_id,metadata)
  values(v_user,'business.registered',p_role::text,v_id,jsonb_build_object('status','pending'));
  return v_id;
end;
$$;
revoke all on function public.register_demandly_business(public.app_role,text,text,text,text,text,text,text,text) from public,anon;
grant execute on function public.register_demandly_business(public.app_role,text,text,text,text,text,text,text,text) to authenticated;

-- Immutable stock movement history. Direct client writes are not granted.
create table if not exists public.inventory_ledger (
  id uuid primary key default gen_random_uuid(),
  stock_id uuid not null references public.stock(id) on delete restrict,
  retailer_id uuid references public.retailers(id) on delete restrict,
  quantity_delta integer not null check(quantity_delta<>0),
  event_type text not null check(event_type in ('sale','return','adjustment','reallocation_in','reallocation_out')),
  reference_id uuid,
  actor_id uuid references public.profiles(id),
  created_at timestamptz not null default now()
);
alter table public.inventory_ledger enable row level security;
drop policy if exists "inventory ledger owner read" on public.inventory_ledger;
create policy "inventory ledger owner read" on public.inventory_ledger for select
 using(retailer_id=public.current_retailer_id() or public.current_role()='admin');
create index if not exists inventory_ledger_stock_created_idx on public.inventory_ledger(stock_id,created_at desc);

-- Persist support requests. Replies/agent workflow require a separate support operations integration.
create table if not exists public.support_tickets (
 id uuid primary key default gen_random_uuid(),
 user_id uuid not null references public.profiles(id) on delete restrict,
 subject text not null check(length(subject) between 3 and 150),
 message text not null check(length(message) between 10 and 5000),
 status text not null default 'open' check(status in ('open','in_progress','resolved','closed')),
 created_at timestamptz not null default now()
);
alter table public.support_tickets enable row level security;
drop policy if exists "support owner read" on public.support_tickets;
create policy "support owner read" on public.support_tickets for select using(user_id=auth.uid() or public.current_role()='admin');
drop policy if exists "support owner create" on public.support_tickets;
create policy "support owner create" on public.support_tickets for insert with check(user_id=auth.uid());
create index if not exists support_tickets_user_created_idx on public.support_tickets(user_id,created_at desc);

-- Settlement requests are not proof of payment. A provider callback must verify payouts separately.
create table if not exists public.settlements (
 id uuid primary key default gen_random_uuid(),
 user_id uuid not null references public.profiles(id) on delete restrict,
 amount numeric(12,2) not null check(amount>0),
 status text not null default 'requested' check(status in ('requested','approved','processing','paid','failed','rejected')),
 provider_reference text,
 requested_at timestamptz not null default now(),
 processed_at timestamptz
);
alter table public.settlements enable row level security;
drop policy if exists "settlement owner read" on public.settlements;
create policy "settlement owner read" on public.settlements for select using(user_id=auth.uid() or public.current_role()='admin');
drop policy if exists "settlement owner request" on public.settlements;
create policy "settlement owner request" on public.settlements for insert with check(user_id=auth.uid() and status='requested');
create index if not exists settlements_user_created_idx on public.settlements(user_id,requested_at desc);

-- Prevent client-side mutation of ledger records; the transactional RPC remains the writer.
revoke insert,update,delete on public.sales from anon,authenticated;
revoke insert,update,delete on public.transactions from anon,authenticated;
revoke insert,update,delete on public.inventory_ledger from anon,authenticated;

create or replace function public.reject_ledger_mutation()
returns trigger language plpgsql as $$ begin raise exception 'Ledger rows are immutable'; end; $$;
drop trigger if exists sales_immutable on public.sales;
create trigger sales_immutable before update or delete on public.sales for each row execute function public.reject_ledger_mutation();
drop trigger if exists inventory_ledger_immutable on public.inventory_ledger;
create trigger inventory_ledger_immutable before update or delete on public.inventory_ledger for each row execute function public.reject_ledger_mutation();

-- Guard retailer account status/trust/limits. Only a verified admin can change them.
create or replace function public.protect_retailer_control_fields()
returns trigger language plpgsql set search_path=public as $$
begin
 if (new.status is distinct from old.status or new.trust_score is distinct from old.trust_score or new.stock_limit is distinct from old.stock_limit or new.phone is distinct from old.phone or new.email is distinct from old.email)
    and public.current_role() <> 'admin' and current_user not in ('postgres','supabase_admin','service_role') then
   raise exception 'Retailer verification and control fields are admin-only';
 end if;
 return new;
end; $$;
drop trigger if exists retailers_protect_control_fields on public.retailers;
create trigger retailers_protect_control_fields before update on public.retailers for each row execute function public.protect_retailer_control_fields();

-- Admin status updates are auditable. Admin users must be provisioned out-of-band by an operator.
create or replace function public.admin_set_business_status(p_kind text,p_id uuid,p_status public.record_status)
returns boolean language plpgsql security definer set search_path=public,pg_temp as $$
begin
 if auth.uid() is null or public.current_role()<>'admin' then raise exception 'FORBIDDEN'; end if;
 if p_status not in ('active','pending','suspended') then raise exception 'INVALID_STATUS'; end if;
 if p_kind='retailer' then update public.retailers set status=p_status where id=p_id;
 elsif p_kind='brand' then update public.brands set status=p_status where id=p_id;
 else raise exception 'INVALID_ENTITY'; end if;
 if not found then return false; end if;
 insert into public.audit_logs(actor_id,action,entity_table,entity_id,metadata)
 values(auth.uid(),'business.status_changed',p_kind,p_id,jsonb_build_object('status',p_status));
 return true;
end; $$;
revoke all on function public.admin_set_business_status(text,uuid,public.record_status) from public,anon;
grant execute on function public.admin_set_business_status(text,uuid,public.record_status) to authenticated;

-- Atomic stock reallocation between retailers. Does not create or destroy total units.
create or replace function public.reallocate_stock(p_stock_id uuid,p_to_retailer_id uuid,p_quantity integer)
returns uuid language plpgsql security definer set search_path=public,pg_temp as $$
declare v_stock public.stock%rowtype; v_from uuid; v_new_stock uuid; v_reallocation uuid;
begin
 if auth.uid() is null or public.current_role()<>'admin' then raise exception 'FORBIDDEN'; end if;
 if p_quantity is null or p_quantity<1 then raise exception 'INVALID_QUANTITY'; end if;
 select * into v_stock from public.stock where id=p_stock_id for update;
 if not found or v_stock.status<>'available' or v_stock.quantity<p_quantity then raise exception 'INSUFFICIENT_STOCK'; end if;
 if v_stock.retailer_id is null or p_to_retailer_id=v_stock.retailer_id then raise exception 'INVALID_DESTINATION'; end if;
 if not exists(select 1 from public.retailers where id=p_to_retailer_id and status='active') then raise exception 'DESTINATION_NOT_ACTIVE'; end if;
 v_from:=v_stock.retailer_id;
 update public.stock set quantity=quantity-p_quantity,status=case when quantity-p_quantity=0 then 'depleted' else status end where id=p_stock_id;
 insert into public.stock(batch_id,retailer_id,quantity,status) values(v_stock.batch_id,p_to_retailer_id,p_quantity,'available') returning id into v_new_stock;
 insert into public.reallocations(stock_id,from_retailer_id,to_retailer_id,action,status) values(p_stock_id,v_from,p_to_retailer_id,'move','approved') returning id into v_reallocation;
 insert into public.inventory_ledger(stock_id,retailer_id,quantity_delta,event_type,reference_id,actor_id) values
  (p_stock_id,v_from,-p_quantity,'reallocation_out',v_reallocation,auth.uid()),
  (v_new_stock,p_to_retailer_id,p_quantity,'reallocation_in',v_reallocation,auth.uid());
 insert into public.audit_logs(actor_id,action,entity_table,entity_id,metadata) values(auth.uid(),'stock.reallocated','stock',v_new_stock,jsonb_build_object('source_stock_id',p_stock_id,'quantity',p_quantity,'reallocation_id',v_reallocation));
 return v_reallocation;
end; $$;
revoke all on function public.reallocate_stock(uuid,uuid,integer) from public,anon;
grant execute on function public.reallocate_stock(uuid,uuid,integer) to authenticated;

-- Extend existing record_sale RPC with expiry validation, immutable inventory history and brand ledger.
create or replace function public.record_sale(p_stock_id uuid,p_quantity integer,p_idempotency_key text)
returns jsonb language plpgsql security definer set search_path=public,pg_temp as $$
declare
 v_uid uuid:=auth.uid(); v_retailer_id uuid; v_stock public.stock%rowtype; v_batch public.batches%rowtype;
 v_product public.products%rowtype; v_brand_user uuid; v_sale_id uuid; v_total numeric(12,2); v_margin numeric(12,2); v_fee numeric(12,2); v_brand_revenue numeric(12,2); v_fee_percent numeric(5,2);
 v_result jsonb;
begin
 if v_uid is null then raise exception 'Authentication required'; end if;
 if p_quantity is null or p_quantity<1 or p_quantity>10000 then raise exception 'Quantity is invalid'; end if;
 if p_idempotency_key is null or length(p_idempotency_key)<16 or length(p_idempotency_key)>128 then raise exception 'Idempotency key is invalid'; end if;
 select id into v_retailer_id from public.retailers where user_id=v_uid and status='active' for update;
 if v_retailer_id is null then raise exception 'Retailer profile not found or not approved'; end if;
 perform pg_advisory_xact_lock(hashtextextended(v_retailer_id::text||':'||p_idempotency_key,0));
 select sale_id into v_sale_id from public.sale_idempotency where retailer_id=v_retailer_id and idempotency_key=p_idempotency_key;
 if v_sale_id is not null then return (select to_jsonb(s) from public.sales s where s.id=v_sale_id); end if;
 select * into v_stock from public.stock where id=p_stock_id and retailer_id=v_retailer_id for update;
 if not found or v_stock.status<>'available' then raise exception 'Stock item not available for this retailer'; end if;
 if v_stock.quantity<p_quantity then raise exception 'Insufficient stock'; end if;
 select * into v_batch from public.batches where id=v_stock.batch_id;
 if v_batch.expiry_date is not null and v_batch.expiry_date<current_date then raise exception 'Expired stock cannot be sold'; end if;
 select * into v_product from public.products where id=v_batch.product_id;
 if v_product.id is null then raise exception 'Product not found'; end if;
 select user_id into v_brand_user from public.brands where id=v_product.brand_id;
 select nullif(value->>'percent','')::numeric into v_fee_percent from public.settings where key='platform_fee_percent';
 if v_fee_percent is null or v_fee_percent<0 or v_fee_percent>25 then raise exception 'Platform fee rate is not configured or outside the permitted range'; end if;
 v_total:=round(v_product.mrp*p_quantity,2); v_margin:=round(v_total*v_product.retailer_margin/100,2); v_fee:=round(v_total*v_fee_percent/100,2); v_brand_revenue:=v_total-v_margin-v_fee;
 if v_brand_revenue<0 then raise exception 'Invalid revenue split'; end if;
 update public.stock set quantity=quantity-p_quantity,status=case when quantity-p_quantity=0 then 'depleted' else status end where id=p_stock_id;
 insert into public.sales(stock_id,retailer_id,quantity,sale_price,retailer_margin,brand_revenue,platform_fee,idempotency_key)
 values(p_stock_id,v_retailer_id,p_quantity,v_total,v_margin,v_brand_revenue,v_fee,p_idempotency_key) returning id into v_sale_id;
 insert into public.sale_idempotency(retailer_id,idempotency_key,sale_id) values(v_retailer_id,p_idempotency_key,v_sale_id);
 insert into public.transactions(user_id,type,amount,status,reference_id) values(v_uid,'retailer_margin',v_margin,'pending',v_sale_id);
 if v_brand_user is not null then insert into public.transactions(user_id,type,amount,status,reference_id) values(v_brand_user,'brand_revenue',v_brand_revenue,'pending',v_sale_id); end if;
 insert into public.inventory_ledger(stock_id,retailer_id,quantity_delta,event_type,reference_id,actor_id) values(p_stock_id,v_retailer_id,-p_quantity,'sale',v_sale_id,v_uid);
 insert into public.audit_logs(actor_id,action,entity_table,entity_id,metadata) values(v_uid,'sale.recorded','sales',v_sale_id,jsonb_build_object('stock_id',p_stock_id,'quantity',p_quantity));
 select to_jsonb(s) into v_result from public.sales s where s.id=v_sale_id;
 return v_result;
end; $$;
revoke all on function public.record_sale(uuid,integer,text) from public,anon;
grant execute on function public.record_sale(uuid,integer,text) to authenticated;

-- Orders inherit the existing buyer_id/items model and gain server-computed totals/idempotency.
alter table public.orders add column if not exists total_amount numeric(12,2) not null default 0 check(total_amount>=0);
alter table public.orders add column if not exists idempotency_key text;
create unique index if not exists orders_buyer_idempotency_unique on public.orders(buyer_id,idempotency_key) where idempotency_key is not null;

create or replace function public.create_demandly_order(p_items jsonb,p_idempotency_key text)
returns jsonb language plpgsql security definer set search_path=public,pg_temp as $$
declare v_uid uuid:=auth.uid(); v_role public.app_role; v_item jsonb; v_product public.products%rowtype; v_brand_status public.record_status; v_brand_id uuid; v_total numeric(12,2):=0; v_items jsonb:='[]'::jsonb; v_order_id uuid; v_qty integer;
begin
 if v_uid is null then raise exception 'UNAUTHENTICATED'; end if;
 select role into v_role from public.profiles where id=v_uid;
 if v_role<>'retailer' then raise exception 'FORBIDDEN'; end if;
 if not exists(select 1 from public.retailers where user_id=v_uid and status='active') then raise exception 'RETAILER_NOT_ACTIVE'; end if;
 if p_items is null or jsonb_typeof(p_items) is distinct from 'array' then raise exception 'INVALID_ITEMS'; end if;
 if jsonb_array_length(p_items)<1 or jsonb_array_length(p_items)>50 then raise exception 'INVALID_ITEMS'; end if;
 if p_idempotency_key is null or length(p_idempotency_key)<16 or length(p_idempotency_key)>128 then raise exception 'INVALID_IDEMPOTENCY_KEY'; end if;
 perform pg_advisory_xact_lock(hashtextextended(v_uid::text||':order:'||p_idempotency_key,0));
 select id into v_order_id from public.orders where buyer_id=v_uid and idempotency_key=p_idempotency_key;
 if v_order_id is not null then return (select to_jsonb(o) from public.orders o where o.id=v_order_id); end if;
 for v_item in select * from jsonb_array_elements(p_items) loop
   if coalesce(v_item->>'product_id','') !~* '^[0-9a-f-]{36}$' or coalesce(v_item->>'quantity','') !~ '^[0-9]+$' then raise exception 'INVALID_ITEM'; end if;
   v_qty:=(v_item->>'quantity')::integer; if v_qty<1 or v_qty>10000 then raise exception 'INVALID_QUANTITY'; end if;
   select * into v_product from public.products where id=(v_item->>'product_id')::uuid;
   if not found then raise exception 'PRODUCT_NOT_FOUND'; end if;
   select status into v_brand_status from public.brands where id=v_product.brand_id;
   if v_brand_status<>'active' then raise exception 'BRAND_NOT_ACTIVE'; end if;
   if v_brand_id is not null and v_brand_id<>v_product.brand_id then raise exception 'ONE_BRAND_PER_ORDER'; end if;
   v_brand_id:=v_product.brand_id;
   v_total:=v_total+v_product.mrp*v_qty;
   v_items:=v_items||jsonb_build_array(jsonb_build_object('product_id',v_product.id,'name',v_product.name,'quantity',v_qty,'unit_price',v_product.mrp));
 end loop;
 insert into public.orders(buyer_id,status,items,total_amount,idempotency_key) values(v_uid,'submitted',v_items,round(v_total,2),p_idempotency_key) returning id into v_order_id;
 insert into public.audit_logs(actor_id,action,entity_table,entity_id,metadata) values(v_uid,'order.created','orders',v_order_id,jsonb_build_object('total',round(v_total,2)));
 return (select to_jsonb(o) from public.orders o where o.id=v_order_id);
end; $$;
revoke all on function public.create_demandly_order(jsonb,text) from public,anon;
grant execute on function public.create_demandly_order(jsonb,text) to authenticated;

create or replace function public.request_demandly_settlement(p_amount numeric)
returns uuid language plpgsql security definer set search_path=public,pg_temp as $$
declare v_uid uuid:=auth.uid(); v_available numeric(12,2); v_reserved numeric(12,2); v_id uuid;
begin
 if v_uid is null then raise exception 'UNAUTHENTICATED'; end if;
 if p_amount is null or p_amount<=0 then raise exception 'INVALID_AMOUNT'; end if;
 perform pg_advisory_xact_lock(hashtextextended(v_uid::text||':settlement',0));
 select coalesce(sum(amount),0) into v_available from public.transactions where user_id=v_uid and status in ('pending','settled');
 select coalesce(sum(amount),0) into v_reserved from public.settlements where user_id=v_uid and status in ('requested','approved','processing','paid');
 if p_amount>greatest(v_available-v_reserved,0) then raise exception 'INSUFFICIENT_LEDGER_BALANCE'; end if;
 insert into public.settlements(user_id,amount,status) values(v_uid,p_amount,'requested') returning id into v_id;
 return v_id;
end; $$;
revoke all on function public.request_demandly_settlement(numeric) from public,anon;
grant execute on function public.request_demandly_settlement(numeric) to authenticated;

-- User preferences are private and do not contain authentication/payment secrets.
create table if not exists public.user_preferences(
 user_id uuid primary key references public.profiles(id) on delete cascade,
 language text not null default 'en' check(language in ('en','te')),
 email_notifications boolean not null default true,
 product_notifications boolean not null default true,
 updated_at timestamptz not null default now()
);
alter table public.user_preferences enable row level security;
drop policy if exists "preferences owner all" on public.user_preferences;
create policy "preferences owner all" on public.user_preferences for all using(user_id=auth.uid()) with check(user_id=auth.uid());

create or replace function public.protect_brand_control_fields()
returns trigger language plpgsql set search_path=public as $$
begin
 if (new.status is distinct from old.status or new.phone is distinct from old.phone or new.business_email is distinct from old.business_email) and public.current_role()<>'admin' and current_user not in ('postgres','supabase_admin','service_role') then
   raise exception 'Brand verification status is admin-only';
 end if;
 return new;
end; $$;
drop trigger if exists brands_protect_control_fields on public.brands;
create trigger brands_protect_control_fields before update on public.brands for each row execute function public.protect_brand_control_fields();

drop policy if exists "notifications own update" on public.notifications;
create policy "notifications own update" on public.notifications for update
 using(user_id=auth.uid()) with check(user_id=auth.uid());

drop policy if exists "audit admin insert" on public.audit_logs;
create policy "audit admin insert" on public.audit_logs for insert
 with check(actor_id=auth.uid() and public.current_role()='admin');

-- Audit records are append-only.
drop trigger if exists audit_logs_immutable on public.audit_logs;
create trigger audit_logs_immutable before update or delete on public.audit_logs
for each row execute function public.reject_ledger_mutation();
