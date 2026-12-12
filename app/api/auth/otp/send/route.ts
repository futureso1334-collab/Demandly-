import { NextResponse } from "next/server";
import { getServerSupabase } from "@/lib/server-auth";
export async function POST(req: Request) {
 try { const {phone}=await req.json();const v=String(phone??"").trim();if(!/^\+[1-9]\d{7,14}$/.test(v))return NextResponse.json({error:"Enter a valid international phone number."},{status:400});const s=await getServerSupabase();const {error}=await s.auth.signInWithOtp({phone:v});if(error)return NextResponse.json({error:error.message},{status:502});return NextResponse.json({ok:true});}
 catch(e){return NextResponse.json({error:e instanceof Error?e.message:"Phone authentication unavailable."},{status:503});}
}
