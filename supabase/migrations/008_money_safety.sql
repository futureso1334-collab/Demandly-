-- One ledger entry per sale, user and type.
create unique index if not exists transactions_once on public.transactions(reference_id, user_id, type) where reference_id is not null;

-- Ledger rows are immutable, so confirmed money collection is recorded separately.
create table if not exists public.sale_collections (
  sale_id uuid primary key references public.sales(id),
  confirmed_by uuid not null references public.profiles(id),
  confirmed_at timestamptz not null default now()
);
alter table public.sale_collections enable row level security; -- server only

-- Only collected (or already settled) money can be withdrawn.
create or replace function public.request_demandly_settlement(p_amount numeric)
returns uuid language plpgsql security definer set search_path=public,pg_temp as $$
declare v_uid uuid:=auth.uid(); v_available numeric; v_reserved numeric; v_id uuid;
begin
  if v_uid is null then raise exception 'UNAUTHENTICATED'; end if;
  if p_amount is null or p_amount<=0 then raise exception 'INVALID_AMOUNT'; end if;
  perform pg_advisory_xact_lock(hashtextextended(v_uid::text||':settlement',0));
  select coalesce(sum(t.amount),0) into v_available from public.transactions t
    where t.user_id=v_uid and (t.status='settled' or (t.status='pending'
      and exists(select 1 from public.sale_collections c where c.sale_id=t.reference_id)));
  select coalesce(sum(amount),0) into v_reserved from public.settlements
    where user_id=v_uid and status in ('requested','approved','processing','paid');
  if p_amount>v_available-v_reserved then raise exception 'INSUFFICIENT_COLLECTED_BALANCE'; end if;
  insert into public.settlements(user_id,amount,status) values(v_uid,p_amount,'requested') returning id into v_id;
  return v_id;
end; $$;
