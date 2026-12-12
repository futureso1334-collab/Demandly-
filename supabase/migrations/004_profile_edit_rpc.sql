-- Additive profile-edit RPC. Updates self-owned descriptive fields only;
-- role, verification state, ledger and payout credentials cannot be edited here.
create or replace function public.update_demandly_profile(
  p_name text default null, p_business_name text default null, p_address text default null,
  p_city text default null, p_state text default null, p_pincode text default null,
  p_gstin text default null, p_category text default null
) returns boolean language plpgsql security definer set search_path=public,pg_temp as $$
declare v_uid uuid:=auth.uid(); v_role public.app_role; v_business_fields boolean;
begin
  if v_uid is null then raise exception 'UNAUTHENTICATED'; end if;
  if p_name is not null and (length(trim(p_name))<2 or length(trim(p_name))>120) then raise exception 'INVALID_NAME'; end if;
  if p_business_name is not null and (length(trim(p_business_name))<2 or length(trim(p_business_name))>160) then raise exception 'INVALID_BUSINESS_NAME'; end if;
  if p_pincode is not null and p_pincode !~ '^[0-9]{6}$' then raise exception 'INVALID_PINCODE'; end if;
  if p_gstin is not null and length(trim(p_gstin))>15 then raise exception 'INVALID_GSTIN'; end if;
  v_business_fields:=p_business_name is not null or p_address is not null or p_city is not null or p_state is not null or p_pincode is not null or p_gstin is not null or p_category is not null;
  select role into v_role from public.profiles where id=v_uid;
  if not found then raise exception 'PROFILE_NOT_FOUND'; end if;
  if p_name is not null then update public.profiles set name=trim(p_name) where id=v_uid; end if;
  if v_role='retailer' then
    update public.retailers set shop_name=coalesce(nullif(trim(p_business_name),''),shop_name), address=coalesce(p_address,address), city=coalesce(p_city,city), state=coalesce(p_state,state), pincode=coalesce(p_pincode,pincode), gstin=case when p_gstin is null then gstin else nullif(trim(p_gstin),'') end, category=coalesce(p_category,category) where user_id=v_uid;
    if not found and v_business_fields then raise exception 'BUSINESS_PROFILE_NOT_FOUND'; end if;
  elsif v_role='brand' then
    update public.brands set company_name=coalesce(nullif(trim(p_business_name),''),company_name), address=coalesce(p_address,address), city=coalesce(p_city,city), state=coalesce(p_state,state), pincode=coalesce(p_pincode,pincode), gst=case when p_gstin is null then gst else nullif(trim(p_gstin),'') end, category=coalesce(p_category,category) where user_id=v_uid;
    if not found and v_business_fields then raise exception 'BUSINESS_PROFILE_NOT_FOUND'; end if;
  elsif v_business_fields then raise exception 'BUSINESS_PROFILE_NOT_ALLOWED'; end if;
  insert into public.audit_logs(actor_id,action,entity_table,entity_id,metadata) values(v_uid,'profile.updated','profiles',v_uid,jsonb_build_object('business_fields',v_business_fields));
  return true;
end; $$;
revoke all on function public.update_demandly_profile(text,text,text,text,text,text,text,text) from public,anon;
grant execute on function public.update_demandly_profile(text,text,text,text,text,text,text,text) to authenticated;
