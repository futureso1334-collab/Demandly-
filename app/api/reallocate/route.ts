import { NextResponse } from "next/server";
import { requireUser } from "@/lib/server-auth";
export async function POST(req: Request) {
 const a=await requireUser(["admin"]);if(a.response)return a.response;
 const b=await req.json().catch(()=>null);
 if(!b||typeof b.stock_id!=="string"||typeof b.to_retailer_id!=="string"||!Number.isInteger(b.quantity)||b.quantity<1)return NextResponse.json({error:"Stock, destination retailer and positive quantity are required."},{status:400});
 const {data,error}=await a.supabase.rpc("reallocate_stock",{p_stock_id:b.stock_id,p_to_retailer_id:b.to_retailer_id,p_quantity:b.quantity});
 if(error)return NextResponse.json({error:error.message},{status:400});
 return NextResponse.json({data:{reallocation_id:data,status:"approved"}},{status:201});
}
