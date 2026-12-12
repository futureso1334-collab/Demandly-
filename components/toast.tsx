"use client";
import { createContext,useCallback,useContext,useState } from "react";
import { CheckCircle2, X } from "lucide-react";
type Toast={id:number;message:string};
const C=createContext<(message:string)=>void>(()=>{});
export const useToast=()=>useContext(C);
export function ToastProvider({children}:{children:React.ReactNode}){const [items,setItems]=useState<Toast[]>([]);const toast=useCallback((message:string)=>{const id=Date.now()+Math.random();setItems(v=>[...v,{id,message}]);setTimeout(()=>setItems(v=>v.filter(x=>x.id!==id)),3200)},[]);return <C.Provider value={toast}>{children}<div className="fixed right-4 top-4 z-[100] flex flex-col gap-2">{items.map(t=><div key={t.id} className="card flex items-center gap-2 px-4 py-3 text-sm shadow-lg"><CheckCircle2 size={17} className="text-green-600"/>{t.message}<button aria-label="Dismiss" onClick={()=>setItems(v=>v.filter(x=>x.id!==t.id))}><X size={14}/></button></div>)}</div></C.Provider>}
