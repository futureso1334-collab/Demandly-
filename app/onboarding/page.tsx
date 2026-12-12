export const dynamic = "force-dynamic";
import Link from "next/link";
import { redirect } from "next/navigation";
import { getServerSupabase } from "@/lib/server-auth";
import { BrandMark } from "@/components/brand-mark";
export default async function Onboarding(){
 const supabase=await getServerSupabase();const {data:{user}}=await supabase.auth.getUser();if(!user || !user.email || !user.email_confirmed_at)redirect("/login");
 const {data:profile}=await supabase.from("profiles").select("role").eq("id",user.id).maybeSingle();
 if(profile?.role==="admin")redirect("/admin");
 const {data:retailer}=await supabase.from("retailers").select("id,status").eq("user_id",user.id).maybeSingle();if(retailer)redirect(retailer.status==="active"?"/retailer":"/account-pending");
 const {data:brand}=await supabase.from("brands").select("id,status").eq("user_id",user.id).maybeSingle();if(brand)redirect(brand.status==="active"?"/brand":"/account-pending");
 return <main className="grid min-h-screen place-items-center p-6"><div className="w-full max-w-lg"><BrandMark/><h1 className="mt-8 font-display text-3xl font-bold">Choose your business account</h1><p className="mt-2 text-sm text-slate-500">Your selection creates a pending business profile. Demandly operations must verify it before commercial activity is enabled.</p><div className="mt-6 grid gap-3"><Link className="card p-5 hover:border-teal-600" href="/register/retailer"><b>Register as a retailer</b><p className="mt-1 text-sm text-slate-500">Kirana shop or retail outlet</p></Link><Link className="card p-5 hover:border-teal-600" href="/register/brand"><b>Register as a brand</b><p className="mt-1 text-sm text-slate-500">Manufacturer or product brand</p></Link></div></div></main>;
}
