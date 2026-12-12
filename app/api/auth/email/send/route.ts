import { NextResponse } from "next/server";
import { getServerSupabase } from "@/lib/server-auth";
export async function POST(req: Request) {
 try { const {email}=await req.json();const v=String(email??"").trim().toLowerCase();if(!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(v))return NextResponse.json({error:"Enter a valid email address."},{status:400});const site=process.env.NEXT_PUBLIC_APP_URL;const s=await getServerSupabase();const {error}=await s.auth.signInWithOtp({email:v,options:{emailRedirectTo:site?`${site.replace(/\/$/,"")}/api/auth/callback`:undefined}});if(error)return NextResponse.json({error:error.message},{status:502});return NextResponse.json({ok:true});}
 catch(e){return NextResponse.json({error:e instanceof Error?e.message:"Email authentication unavailable."},{status:503});}
}
