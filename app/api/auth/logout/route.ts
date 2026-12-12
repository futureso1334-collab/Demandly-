import { json, authClient } from "@/app/api/_lib";
export async function POST() {
 try { const supabase=await authClient(); const {error}=await supabase.auth.signOut(); if(error) return json({error:"Unable to end the session."},400); return json({ok:true}); }
 catch { return json({error:"Authentication service unavailable."},503); }
}
