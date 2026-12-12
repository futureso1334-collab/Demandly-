"use client";
import {useEffect,useState} from "react";
import {PageTitle,SectionCard} from "@/components/ui";
import {money} from "@/lib/utils";
export default function WalletPage(){const [data,setData]=useState<any>(null),[error,setError]=useState("");
useEffect(()=>{fetch("/api/wallet").then(async r=>{const d=await r.json();if(!r.ok)throw new Error(d.error);setData(d)}).catch(e=>setError(e.message))},[]);
return <><PageTitle title="Wallet ledger" subtitle="Immutable earnings and settlement entries. Pending entries are not confirmed payouts."/>{error&&<p role="alert" className="text-sm text-red-600">{error}</p>}<SectionCard title="Transactions"><div className="overflow-x-auto"><table className="w-full text-left text-sm"><thead><tr><th>Type</th><th>Amount</th><th>Status</th><th>Date</th></tr></thead><tbody>{(data?.transactions||[]).map((x:any)=><tr key={x.id} className="border-t"><td className="py-3">{x.type}</td><td>{money(Number(x.amount))}</td><td>{x.status}</td><td>{new Date(x.created_at).toLocaleString()}</td></tr>)}</tbody></table>{data&&!data.transactions.length&&<p className="py-6 text-center text-sm text-slate-500">No ledger entries yet.</p>}</div></SectionCard></>;
}
