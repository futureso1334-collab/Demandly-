"use client";
import {useEffect,useState} from "react";
import {PageTitle,SectionCard} from "@/components/ui";
type Row={id:string;quantity:number;status:string;batches?:{batch_number:string;expiry_date:string;products?:{name:string;mrp:number}}};
export default function Stock(){const [rows,setRows]=useState<Row[]>([]),[error,setError]=useState("");
useEffect(()=>{fetch("/api/retailer/stock").then(async r=>{const d=await r.json();if(!r.ok)throw new Error(d.error);setRows(d.data||[])}).catch(e=>setError(e.message))},[]);
return <><PageTitle title="My stock" subtitle="Stock assigned to your retailer account, grouped by batch."/>{error&&<p role="alert" className="mb-4 text-sm text-red-600">{error}</p>}<SectionCard title="Inventory"><div className="overflow-x-auto"><table className="w-full text-left text-sm"><thead><tr><th>Product</th><th>Batch</th><th>Available</th><th>Expiry</th><th>Status</th></tr></thead><tbody>{rows.map(x=><tr key={x.id} className="border-t"><td className="py-3">{x.batches?.products?.name||"Product"}</td><td>{x.batches?.batch_number||"—"}</td><td>{x.quantity}</td><td>{x.batches?.expiry_date||"—"}</td><td>{x.status}</td></tr>)}</tbody></table>{!rows.length&&!error&&<p className="py-6 text-center text-sm text-slate-500">No inventory has been assigned yet.</p>}</div></SectionCard></>;
}
