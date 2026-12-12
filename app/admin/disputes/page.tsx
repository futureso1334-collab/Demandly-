"use client";
import {useEffect,useState} from "react";import {PageTitle,SectionCard} from "@/components/ui";
export default function Disputes(){const [rows,setRows]=useState<any[]>([]),[error,setError]=useState("");
async function load(){const r=await fetch("/api/disputes");const d=await r.json();if(!r.ok)throw new Error(d.error);setRows(d.data||[])}
useEffect(()=>{load().catch(e=>setError(e.message))},[]);
async function resolve(id:string){try{const r=await fetch(`/api/admin/disputes/${id}`,{method:"PATCH",headers:{"Content-Type":"application/json"},body:JSON.stringify({status:"resolved",resolution:"Reviewed by admin"})});const d=await r.json();if(!r.ok)throw new Error(d.error);await load()}catch(e){setError(e instanceof Error?e.message:"Unable to resolve dispute")}}
return <><PageTitle title="Disputes & mismatches" subtitle="Review and resolve persisted retailer disputes."/>{error&&<p role="alert" className="mb-4 text-sm text-red-600">{error}</p>}<SectionCard title="Disputes"><div className="space-y-3">{rows.map(x=><div key={x.id} className="flex flex-wrap items-center justify-between gap-3 border-b py-3"><div><p className="font-semibold">{x.reason}</p><p className="text-xs text-slate-500">{x.id} · {x.status} · {new Date(x.created_at).toLocaleString()}</p></div>{x.status!=="resolved"&&<button className="btn-secondary" onClick={()=>resolve(x.id)}>Resolve</button>}</div>)}{!rows.length&&!error&&<p className="text-sm text-slate-500">No disputes have been reported.</p>}</div></SectionCard></>;
}
