import {PageTitle,StatCard,SectionCard} from "@/components/ui";import {Users,Building2,Package,AlertTriangle,ShoppingCart} from "lucide-react";import Link from "next/link";import {requireUser} from "@/lib/server-auth";import {redirect} from "next/navigation";
export default async function Admin(){
 const auth=await requireUser(["admin"]);if(auth.response||!auth.profile||!auth.user)redirect("/login");const {supabase}=auth;
 const [retailers,brands,stock,sales,disputes]=await Promise.all([
  supabase.from("retailers").select("id",{count:"exact",head:true}),supabase.from("brands").select("id",{count:"exact",head:true}),
  supabase.from("stock").select("id",{count:"exact",head:true}),supabase.from("sales").select("id",{count:"exact",head:true}),
  supabase.from("disputes").select("id",{count:"exact",head:true}).in("status",["open","investigating"])
 ]);
 const failed=[retailers,brands,stock,sales,disputes].some(x=>x.error);
 return <><PageTitle title="Control tower" subtitle="Live counts from the Demandly database; no synthetic metrics."/><div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4"><StatCard label="Retailer accounts" value={String(retailers.count??"—")} icon={Users}/><StatCard label="Brand accounts" value={String(brands.count??"—")} icon={Building2}/><StatCard label="Stock records" value={String(stock.count??"—")} icon={Package}/><StatCard label="Open disputes" value={String(disputes.count??"—")} icon={AlertTriangle}/></div>{failed&&<p role="alert" className="mt-4 text-sm text-red-700">One or more live queries failed. Metrics may be incomplete.</p>}<div className="mt-6"><SectionCard title="Administration"><p className="text-sm text-slate-600">{failed?"—":sales.count??0} recorded sales. Select an operational area to review persisted records.</p><div className="mt-4 grid gap-3 sm:grid-cols-3">{[["Retailers","/admin/retailers"],["Brands","/admin/brands"],["Stock","/admin/stock"],["Disputes","/admin/disputes"],["Settings","/admin/settings"]].map(([t,u])=><Link key={u} href={u} className="rounded-xl border p-4 text-sm font-semibold hover:border-teal-600">{t} →</Link>)}</div></SectionCard></div></>;
}
