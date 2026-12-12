import {PageTitle,StatCard,SectionCard} from "@/components/ui";
import {IndianRupee,Package,TrendingUp,ScanLine} from "lucide-react";import Link from "next/link";
import {requireUser} from "@/lib/server-auth";import {redirect} from "next/navigation";import {money} from "@/lib/utils";
export default async function RetailerHome(){
 const auth=await requireUser(["retailer"]);if(auth.response||!auth.profile||!auth.user)redirect("/login");const {supabase,profile}=auth;
 const {data:retailer}=await supabase.from("retailers").select("id,shop_name,status").eq("user_id",profile.id).maybeSingle();
 if(!retailer)return <><PageTitle title="Complete your retailer profile" subtitle="Register your shop before using inventory and sales."/><Link className="btn-primary inline-flex mt-4" href="/register/retailer">Complete registration</Link></>;
 const [stock,sales,wallet]=await Promise.all([
  supabase.from("stock").select("quantity").eq("retailer_id",retailer.id).eq("status","available"),
  supabase.from("sales").select("quantity,sale_price,retailer_margin,sold_at").eq("retailer_id",retailer.id).gte("sold_at",new Date(new Date().setHours(0,0,0,0)).toISOString()),
  supabase.from("transactions").select("amount,status").eq("user_id",profile.id)
 ]);
 const units=(stock.data??[]).reduce((a,x)=>a+Number(x.quantity),0),salesTotal=(sales.data??[]).reduce((a,x)=>a+Number(x.sale_price),0),margin=(wallet.data??[]).filter(x=>x.status!=="failed").reduce((a,x)=>a+Number(x.amount),0);
 const err=stock.error||sales.error||wallet.error;
 return <><PageTitle title={`Welcome, ${profile.name}`} subtitle={`${retailer.shop_name} · Account ${retailer.status}` } action={<Link href="/retailer/scan" className="btn-primary inline-flex items-center gap-2"><ScanLine size={17}/> Scan a sale</Link>}/>{err&&<p role="alert" className="mb-4 text-sm text-red-700">Some live metrics could not be loaded. Refresh after checking your connection.</p>}<div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3"><StatCard label="Today's recorded sales" value={err?"—":money(salesTotal)} change={err?"Live data unavailable":`${sales.data?.length??0} verified sale records`} icon={IndianRupee}/><StatCard label="Available stock units" value={err?"—":String(units)} change={err?"Live data unavailable":"From assigned inventory"} icon={Package}/><StatCard label="Wallet ledger total" value={err?"—":money(margin)} change={err?"Live data unavailable":"Ledger entries; not a bank balance"} icon={TrendingUp}/></div><div className="mt-6"><SectionCard title="Getting started"><p className="text-sm text-slate-600">Only assigned stock, database-recorded sales and ledger entries are shown here. Your account must be approved before stock can be allocated.</p><div className="mt-4 flex flex-wrap gap-3"><Link className="btn-secondary" href="/retailer/stock">View inventory</Link><Link className="btn-secondary" href="/retailer/wallet">View wallet ledger</Link><Link className="btn-secondary" href="/retailer/orders">View orders</Link></div></SectionCard></div></>;
}
