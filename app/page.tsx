export const dynamic = "force-dynamic";
import Link from "next/link";
import { redirect } from "next/navigation";
import { getServerSupabase } from "@/lib/server-auth";
import { ArrowRight, ChartNoAxesCombined, Store, Truck, ShieldCheck, MapPin } from "lucide-react";
import { BrandMark } from "@/components/brand-mark";

export default async function Home(){
  try {
    const supabase=await getServerSupabase();
    const {data:{user}}=await supabase.auth.getUser();
    if(user){
      const {data:profile}=await supabase.from("profiles").select("role").eq("id",user.id).maybeSingle();
      if(profile?.role) redirect(`/${profile.role}`);
      redirect("/onboarding");
    }
  } catch (e) { if(e instanceof Error && e.message.includes("NEXT_REDIRECT")) throw e; }
  return <main className="overflow-hidden"><nav className="mx-auto flex max-w-7xl items-center justify-between px-5 py-5"><BrandMark/><div className="flex items-center gap-3"><Link href="/login" className="hidden px-3 py-2 text-sm font-semibold sm:block">Log in</Link><Link href="/login" className="btn-primary text-sm">Join the network</Link></div></nav><section className="relative mx-auto grid max-w-7xl items-center gap-12 px-5 pb-20 pt-12 md:grid-cols-[1.05fr_.95fr] md:pb-28 md:pt-20"><div className="absolute -right-32 -top-24 -z-10 size-[520px] rounded-full bg-teal-100/60 blur-3xl"/><div><span className="badge badge-teal mb-5">A smarter distribution network for Bharat</span><h1 className="font-display text-4xl font-bold leading-[1.13] tracking-tight md:text-6xl">Stock moves where <span className="text-teal-700">demand lives.</span></h1><p className="mt-6 max-w-xl text-lg leading-8 text-slate-600">Demandly connects local brands and retailers with verified product, inventory and sales records.</p><div className="mt-8 flex flex-wrap gap-3"><Link href="/login" className="btn-primary inline-flex items-center gap-2">Sign in <ArrowRight size={17}/></Link><Link href="/onboarding" className="btn-secondary inline-flex items-center gap-2">Business onboarding</Link></div><div className="mt-8 flex flex-wrap gap-6 text-xs font-semibold text-slate-500"><span className="flex items-center gap-2"><ShieldCheck size={16} className="text-teal-700"/> Verified accounts</span><span className="flex items-center gap-2"><MapPin size={16} className="text-teal-700"/> Local distribution</span></div></div><div className="relative rounded-[28px] bg-[#e9f3ef] p-8"><div className="rounded-2xl bg-white p-8 shadow-xl"><p className="text-xs font-bold uppercase tracking-widest text-teal-700">One connected network</p><h2 className="mt-3 font-display text-2xl font-bold">Retailers, brands and operations in one place.</h2><p className="mt-3 text-sm leading-6 text-slate-600">Live business records are available after authentication and account verification.</p><div className="mt-6 grid grid-cols-3 gap-3 text-center text-xs font-semibold"><div className="rounded-xl bg-stone-50 p-3"><Store className="mx-auto mb-1"/>Retailers</div><div className="rounded-xl bg-stone-50 p-3"><ChartNoAxesCombined className="mx-auto mb-1"/>Brands</div><div className="rounded-xl bg-stone-50 p-3"><Truck className="mx-auto mb-1"/>Operations</div></div></div></div></section><footer className="flex flex-wrap items-center justify-between gap-3 border-t px-5 py-7 text-xs text-slate-500"><BrandMark/><span>© 2026 Demandly · Local commerce distribution</span></footer></main>;
}
