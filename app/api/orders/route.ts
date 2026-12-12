import { NextResponse } from "next/server";
import { requireUser } from "@/lib/server-auth";
export async function GET() {
 const a=await requireUser(["retailer","admin"]);if(a.response)return a.response;
 const {data,error}=await a.supabase.from("orders").select("id,status,items,total_amount,created_at,updated_at").eq("buyer_id",a.user!.id).order("created_at",{ascending:false}).limit(100);
 if(error)return NextResponse.json({error:"Unable to load order history."},{status:503});
 return NextResponse.json({data:data??[]});
}
export async function POST(req:Request) {
 const a=await requireUser(["retailer"]);if(a.response)return a.response;
 const b=await req.json().catch(()=>null);
 if(!b||!Array.isArray(b.items)||!b.items.length||b.items.length>50)return NextResponse.json({error:"Valid order items are required."},{status:400});
 const key=typeof b.idempotency_key==="string"&&b.idempotency_key.length>=16?b.idempotency_key:crypto.randomUUID();
 const {data,error}=await a.supabase.rpc("create_demandly_order",{p_items:b.items,p_idempotency_key:key});
 if(error)return NextResponse.json({error:error.message},{status:400});
 return NextResponse.json({data},{status:201});
}
