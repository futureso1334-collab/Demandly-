-- Demo seed: 3 brands, 10 products, 20 retailers, 100 stock rows, 50 sales, 5 disputes, 3 reallocation suggestions.
-- Run after the schema migration in a fresh Supabase project. Creates demo Auth identities and matching profiles.
do $$
declare
 b1 uuid := gen_random_uuid(); b2 uuid := gen_random_uuid(); b3 uuid := gen_random_uuid(); ub1 uuid := gen_random_uuid(); ub2 uuid := gen_random_uuid(); ub3 uuid := gen_random_uuid();
 rids uuid[] := array[]::uuid[]; pids uuid[] := array[]::uuid[]; bids uuid[] := array[]::uuid[];
 sid uuid; rid uuid; uid uuid; pid uuid; i int; j int; qty int; mrp numeric; mid uuid;
 names text[] := array['Sri Lakshmi Kirana','Sai General Stores','Vijaya Mart','Raju Kirana & More','Mahalakshmi Stores','Green Basket','Annapurna Traders','City Corner Mart','Srinivas Provision','Balaji Daily Needs','Fresh Choice','Kavya Stores','Ganesh Kirana','Metro Mini Mart','Sree Venkateshwara','Naveen General Store','Haritha Supermarket','Om Sai Stores','Kakatiya Kirana','Mango Tree Mart'];
 pins text[] := array['500001','500003','500016','500034','500081'];
 product_names text[] := array['Ragi Choco Bites','Jowar Puffs','Foxtail Millet Mix','Millet Breakfast Cup','Aloe Vera Gel','Neem Face Wash','Herbal Hair Oil','Masala Peanuts','Banana Chips','Karam Sev'];
 brand_ids uuid[]; 
begin
 insert into auth.users(id,aud,role,email,encrypted_password,email_confirmed_at,raw_app_meta_data,raw_user_meta_data,created_at,updated_at)
 values
 (ub1,'authenticated','authenticated','demo-millet@demandly.local',crypt('DemandlyDemo!2026',gen_salt('bf')),now(),'{"provider":"email","providers":["email"]}'::jsonb,'{}'::jsonb,now(),now()),
 (ub2,'authenticated','authenticated','demo-herbal@demandly.local',crypt('DemandlyDemo!2026',gen_salt('bf')),now(),'{"provider":"email","providers":["email"]}'::jsonb,'{}'::jsonb,now(),now()),
 (ub3,'authenticated','authenticated','demo-snacks@demandly.local',crypt('DemandlyDemo!2026',gen_salt('bf')),now(),'{"provider":"email","providers":["email"]}'::jsonb,'{}'::jsonb,now(),now());
 insert into public.profiles(id,role,name,email) values
 (ub1,'brand','Millet Munch','demo-millet@demandly.local'),
 (ub2,'brand','Pure Herbal Care','demo-herbal@demandly.local'),
 (ub3,'brand','Desi Snacks Co.','demo-snacks@demandly.local');
 insert into public.brands(id,user_id,company_name,gst,category,status) values
 (b1,ub1,'Millet Munch','36AABCM1001A1Z5','Food & nutrition','active'),
 (b2,ub2,'Pure Herbal Care','36AABCP2002B1Z4','Beauty & personal care','active'),
 (b3,ub3,'Desi Snacks Co.','36AABCD3003C1Z3','Snacks','active');
 brand_ids:=array[b1,b1,b1,b1,b2,b2,b2,b3,b3,b3];
 for i in 1..10 loop
  pid:=gen_random_uuid(); pids:=array_append(pids,pid);
  insert into public.products(id,brand_id,name,category,mrp,retailer_margin,shelf_life_days)
  values(pid,brand_ids[i],product_names[i],case when i<=4 then 'Food' when i<=7 then 'Beauty' else 'Snacks' end,
  case i when 1 then 60 when 2 then 35 when 3 then 120 when 4 then 85 when 5 then 149 when 6 then 99 when 7 then 189 when 8 then 25 when 9 then 40 else 30 end,
  case i when 1 then 18 when 2 then 20 when 3 then 19 when 4 then 21 when 5 then 22 when 6 then 20 when 7 then 24 when 8 then 16 when 9 then 18 else 17 end,
  case when i<=4 then 180 when i<=7 then 365 else 120 end);
 end loop;
 for i in 1..20 loop
  rid:=gen_random_uuid();uid:=gen_random_uuid();rids:=array_append(rids,rid);
  insert into auth.users(id,aud,role,email,encrypted_password,email_confirmed_at,raw_app_meta_data,raw_user_meta_data,created_at,updated_at)
  values(uid,'authenticated','authenticated','demo-retailer-'||i||'@demandly.local',crypt('DemandlyDemo!2026',gen_salt('bf')),now(),'{"provider":"email","providers":["email"]}'::jsonb,'{}'::jsonb,now(),now());
  insert into public.profiles(id,role,name,email) values(uid,'retailer','Shop Owner '||i,'demo-retailer-'||i||'@demandly.local');
  insert into public.retailers(id,user_id,shop_name,owner_name,address,pincode,category,trust_score,stock_limit,status)
  values(rid,uid,names[i],'Shop Owner '||i,'Hyderabad, Telangana',pins[((i-1)%5)+1],'Kirana / General',50+((i*7)%48),200,'active');
 end loop;
 for i in 1..100 loop
  pid:=pids[((i-1)%10)+1]; rid:=rids[((i-1)%20)+1]; qty:=5+(i%28);
  mid:=gen_random_uuid();
  insert into public.batches(id,product_id,batch_number,manufacturing_date,expiry_date,quantity)
  values(mid,pid,'DM-'||to_char(i,'FM000'),current_date-(i%50),current_date+90+(i%240),qty);
  sid:=gen_random_uuid();bids:=array_append(bids,sid);
  insert into public.stock(id,batch_id,retailer_id,quantity,received_at,status)
  values(sid,mid,rid,qty,now()-((i%24)||' days')::interval,'available');
 end loop;
 for i in 1..50 loop
  sid:=bids[((i-1)%100)+1];rid:=rids[((i-1)%20)+1];qty:=1+(i%4);
  select p.mrp into mrp from public.products p join public.batches b on b.product_id=p.id join public.stock s on s.batch_id=b.id where s.id=sid;
  insert into public.sales(stock_id,retailer_id,quantity,sale_price,retailer_margin,brand_revenue,platform_fee,sold_at)
  values(sid,rid,qty,mrp*qty,(mrp*qty)*.18,(mrp*qty)*.79,(mrp*qty)*.03,now()-((i%30)||' days')::interval);
 end loop;
 for i in 1..5 loop
  insert into public.disputes(retailer_id,reason,status,resolution)
  values(rids[i],'Demo quantity / batch mismatch',case when i=5 then 'resolved'::public.record_status else 'open'::public.record_status end,case when i=5 then 'Verified and closed' else null end);
 end loop;
 for i in 1..3 loop
  insert into public.reallocations(stock_id,from_retailer_id,action,status)
  values(bids[i],rids[i],'move','suggested');
 end loop;
end $$;
