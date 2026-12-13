import { NextResponse } from "next/server";
import { json, authClient } from "@/app/api/_lib";
export async function POST(req: Request) {
 try { const supabase=await authClient(); const {error}=await supabase.auth.signOut(); if(error) return json({error:"Unable to end the session."},400); const ct=req.headers.get("content-type")||""; if(ct.includes("application/x-www-form-urlencoded")||ct.includes("multipart/form-data")) return NextResponse.redirect(new URL("/login",req.url),303); return json({ok:true}); }
 catch { return json({error:"Authentication service unavailable."},503); }
}
