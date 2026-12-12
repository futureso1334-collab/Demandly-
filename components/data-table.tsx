"use client";
import {useEffect,useState} from "react";
export function StockTable({compact=false}:{compact?:boolean}) {
  const [rows,setRows]=useState<any[]>([]);
  const [error,setError]=useState("");
  useEffect(()=>{fetch("/api/retailer/stock").then(async r=>{const d=await r.json();if(!r.ok)throw new Error(d.error);setRows(d.data||[])}).catch(e=>setError(e.message))},[]);
  return <div className="overflow-x-auto">{error&&<p role="alert" className="mb-3 text-sm text-red-600">{error}</p>}<table className="w-full min-w-[620px] text-left text-sm"><thead className="text-xs uppercase tracking-wide text-slate-400"><tr><th className="pb-3">Product</th><th className="pb-3">Batch</th><th className="pb-3">Units</th><th className="pb-3">Expiry</th><th className="pb-3">Status</th></tr></thead><tbody>{rows.slice(0,compact?4:100).map(r=><tr key={r.id} className="border-t"><td className="py-3 font-semibold">{r.batches?.products?.name||"Product"}</td><td>{r.batches?.batch_number||"—"}</td><td>{r.quantity}</td><td>{r.batches?.expiry_date||"—"}</td><td>{r.status}</td></tr>)}</tbody></table>{!rows.length&&!error&&<p className="py-5 text-sm text-slate-500">No stock records found.</p>}</div>;
}
