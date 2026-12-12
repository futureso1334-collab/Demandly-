"use client";
import { useState } from "react";
import { useRouter } from "next/navigation";
import { getSupabase } from "@/lib/supabase";

export function AuthLogin() {
  const [mode, setMode] = useState<"phone" | "email">("phone");
  const [phone, setPhone] = useState("+91");
  const [email, setEmail] = useState("");
  const [token, setToken] = useState("");
  const [sent, setSent] = useState(false);
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState("");
  const router = useRouter();

  async function send() {
    setBusy(true); setMessage("");
    try {
      const supabase = getSupabase();
      const { error } = mode === "phone"
        ? await supabase.auth.signInWithOtp({ phone: phone.trim() })
        : await supabase.auth.signInWithOtp({ email: email.trim().toLowerCase(), options: { emailRedirectTo: `${window.location.origin}/api/auth/callback` } });
      if (error) throw error;
      setSent(true);
      setMessage(mode === "phone" ? "SMS verification code sent by your configured provider." : "Sign-in link sent. Open it on this device to continue.");
    } catch (e) { setMessage(e instanceof Error ? e.message : "Authentication service unavailable."); }
    finally { setBusy(false); }
  }
  async function verify() {
    setBusy(true); setMessage("");
    try {
      const { error } = await getSupabase().auth.verifyOtp({ phone: phone.trim(), token: token.trim(), type: "sms" });
      if (error) throw error;
      router.replace("/"); router.refresh();
    } catch (e) { setMessage(e instanceof Error ? e.message : "Verification failed."); }
    finally { setBusy(false); }
  }
  return <div className="space-y-4">
    <div className="grid grid-cols-2 gap-2 rounded-lg bg-stone-100 p-1">
      <button type="button" onClick={() => {setMode("phone");setSent(false);setMessage("");}} className={`rounded-md py-2 text-sm font-semibold ${mode==="phone"?"bg-white shadow":""}`}>Phone number</button>
      <button type="button" onClick={() => {setMode("email");setSent(false);setMessage("");}} className={`rounded-md py-2 text-sm font-semibold ${mode==="email"?"bg-white shadow":""}`}>Email</button>
    </div>
    {mode === "phone" ? <><label className="block text-sm font-semibold">Phone number</label><input className="field" autoComplete="tel" inputMode="tel" value={phone} onChange={e=>setPhone(e.target.value)} placeholder="+919876543210"/>{sent && <><label className="block text-sm font-semibold">Verification code</label><input className="field" inputMode="numeric" autoComplete="one-time-code" value={token} onChange={e=>setToken(e.target.value)} placeholder="SMS code"/></>}</> : <><label className="block text-sm font-semibold">Email address</label><input className="field" type="email" autoComplete="email" value={email} onChange={e=>setEmail(e.target.value)} placeholder="you@company.com"/></>}
    {message && <p role="status" className="rounded-lg bg-stone-100 p-3 text-sm text-slate-700">{message}</p>}
    {mode==="phone"&&sent ? <button className="btn-primary w-full" disabled={busy||!token} onClick={verify}>{busy?"Verifying…":"Verify and sign in"}</button> : <button className="btn-primary w-full" disabled={busy} onClick={send}>{busy?"Sending…":mode==="phone"?"Send SMS code":"Email me a sign-in link"}</button>}
    <p className="text-center text-xs text-slate-500">Sign-in is provided by Supabase Auth. Account permissions are checked server-side.</p>
  </div>;
}
