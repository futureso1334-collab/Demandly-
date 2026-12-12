"use client";
import {useEffect,useState} from "react";import {PageTitle,SectionCard} from "@/components/ui";
export default function BrandStock(){const [rows,setRows]=useState<any[]>([]),[error,setError]=useState("");
useEffect(()=>{fetch("/api/brand/stock").then(async r=>{const d=await r.json();if(!r.ok)throw new Error(d.error);setRows(d.data||[])}).catch(e=>setError(e.message))},[]);
return <><PageTitle title="Stock distribution" subtitle="Assigned inventory for your brand, sourced from Supabase."/>{error&&<p role="alert" className="text-sm text-red-600">{error}</p>}<SectionCard title="Retail stock"><div className="space-y-3">{rows.map(x=><div key={x.id} className="flex justify-between border-b py-2 text-sm"><span>{x.product_name||x.id} · {x.retailer_name||"Retail location"}</span><b>{x.quantity} units</b></div>)}{!rows.length&&!error&&<p className="text-sm text-slate-500">No distributed stock found.</p>}</div></SectionCard></>;
}
