"use client";

import { useState, type FormEvent } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { GoogleButton } from "@/components/google-button";
import { signupSchema, fieldErrors } from "@/lib/auth-schema";
import { BrandMark } from "@/components/brand-mark";
import { getSupabase } from "@/lib/supabase";
import { getAuthRedirectUrl } from "@/lib/auth-redirect";


export default function RegisterPage() {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState("");
  const [created, setCreated] = useState(false);
  const router = useRouter();

  async function createAccount(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setMessage("");
    const normalizedEmail = email.trim().toLowerCase();
    const check = signupSchema.safeParse({ email, password, confirm: confirmPassword });
    if (!check.success) return setMessage(fieldErrors(check.error));
    setBusy(true);
    try {
      const { data, error } = await getSupabase().auth.signUp({
        email: normalizedEmail,
        password,
        options: {
          emailRedirectTo: getAuthRedirectUrl("/api/auth/callback?next=%2Fonboarding"),
        },
      });
      if (error) throw error;
      if (data.session) {
        router.replace("/onboarding");
        router.refresh();
        return;
      }
      setCreated(true);
      setMessage("Check your email and open the confirmation link. If nothing arrives, check spam, resend, or log in / reset your password if you already have an account.");
    } catch (error) {
      setMessage(error instanceof Error ? error.message : "Account creation failed.");
    } finally {
      setBusy(false);
    }
  }

  async function resend() {
    setBusy(true);
    const { error } = await getSupabase().auth.resend({ type: "signup", email: email.trim().toLowerCase(),
      options: { emailRedirectTo: getAuthRedirectUrl("/api/auth/callback?next=%2Fonboarding") } });
    setMessage(error ? error.message : "Confirmation email requested again.");
    setBusy(false);
  }

  return (
    <main className="grid min-h-screen md:grid-cols-2">
      <div className="hidden flex-col justify-between bg-teal-800 p-12 text-white md:flex">
        <BrandMark light />
        <div><p className="text-sm font-semibold text-teal-200">THE LOCAL COMMERCE NETWORK</p>
          <h1 className="mt-4 max-w-lg font-display text-5xl font-bold leading-tight">Better shelves. Stronger neighbourhoods.</h1>
          <p className="mt-5 max-w-md leading-7 text-teal-100">Create your Demandly account and grow with your local commerce network.</p></div>
        <p className="text-xs text-teal-200">Demandly · Stock moves where demand lives.</p>
      </div>
      <div className="flex items-center justify-center p-6"><div className="w-full max-w-md">
        <BrandMark />
        <h2 className="mt-10 font-display text-3xl font-bold">Create your account</h2>
        <p className="mt-2 text-sm text-slate-500">Use your email address and a secure password.</p>
        <form className="card mt-7 space-y-4 p-6" onSubmit={createAccount}>
          <label className="block text-sm font-semibold" htmlFor="register-email">Email address</label>
          <input id="register-email" className="field" type="email" autoComplete="email" value={email}
            onChange={event => setEmail(event.target.value)} placeholder="you@example.com" required disabled={created} />
          <label className="block text-sm font-semibold" htmlFor="register-password">Password</label>
          <input id="register-password" className="field" type="password" autoComplete="new-password" value={password}
            onChange={event => setPassword(event.target.value)} minLength={10} required disabled={created} />
          <p className="-mt-2 text-xs text-slate-500">At least 10 characters, including a letter and a number.</p>
          <label className="block text-sm font-semibold" htmlFor="register-confirm">Confirm password</label>
          <input id="register-confirm" className="field" type="password" autoComplete="new-password" value={confirmPassword}
            onChange={event => setConfirmPassword(event.target.value)} required disabled={created} />
          <button type="submit" className="btn-primary w-full" disabled={busy || created || !email.trim() || !password || !confirmPassword}>
            {busy ? "Creating account…" : created ? "Confirmation email sent" : "Create Account"}
          </button>
          {message && <p role="status" aria-live="polite" className="rounded-lg bg-stone-100 p-3 text-sm text-slate-700">{message}</p>}
          {created && <button type="button" className="btn-primary w-full" disabled={busy} onClick={() => void resend()}>Resend email</button>}
          {!created && <GoogleButton />}
          {created && <button type="button" className="w-full text-sm font-semibold text-teal-700 hover:underline" onClick={() => router.replace("/login")}>Continue to login</button>}
          <p className="border-t border-slate-200 pt-4 text-center text-sm text-slate-600">Already have an account? <Link className="font-semibold text-teal-700 hover:underline" href="/login">Login</Link></p>
        </form>
      </div></div>
    </main>
  );
}
