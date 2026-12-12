"use client";
import {useEffect,useState} from "react";import {PageTitle,SectionCard} from "@/components/ui";
export default function Demand(){const [rows,setRows]=useState<any[]>([]),[error,setError]=useState("");
useEffect(()=>{fetch("/api/demand").then(async r=>{const d=await r.json();if(!r.ok)throw new Error(d.error);setRows(d.data||[])}).catch(e=>setError(e.message))},[]);
return <><PageTitle title="Demand analytics" subtitle="Derived from recorded transactions only."/>{error&&<p role="alert" className="mb-4 text-sm text-red-600">{error}</p>}<SectionCard title="Sales activity (last 30 days)"><p className="text-sm text-slate-500">{error?"Live data unavailable":`${rows.length} underlying records returned.`} Neighbourhood aggregation requires retailer pincode fields and will appear when present in the database.</p></SectionCard></>;
}
