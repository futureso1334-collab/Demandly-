"use client";

import { useEffect, useState } from "react";
import { GoogleButton } from "@/components/google-button";
import { loginSchema, fieldErrors } from "@/lib/auth-schema";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { getSupabase } from "@/lib/supabase";
import { getAuthRedirectUrl } from "@/lib/auth-redirect";

export function AuthLogin() {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState("");
  const router = useRouter();

  useEffect(() => {
    if (new URLSearchParams(window.location.search).get("error")) setMessage("That link is invalid or expired. Open it in the same browser you requested it from, or request a new one.");
  }, []);

  async function login() {
    const check = loginSchema.safeParse({ email, password });
    if (!check.success) return setMessage(fieldErrors(check.error));
    setBusy(true);
    setMessage("");
    try {
      const { error } = await getSupabase().auth.signInWithPassword({
        email: email.trim().toLowerCase(),
        password,
      });
      if (error) throw error;
      router.replace("/onboarding");
      router.refresh();
    } catch (error) {
      setMessage(error instanceof Error ? error.message : "Unable to sign in.");
    } finally {
      setBusy(false);
    }
  }

  async function sendPasswordReset() {
    if (!email.trim()) {
      setMessage("Enter your email address first.");
      return;
    }
    setBusy(true);
    setMessage("");
    try {
      const { error } = await getSupabase().auth.resetPasswordForEmail(
        email.trim().toLowerCase(),
        { redirectTo: getAuthRedirectUrl("/api/auth/callback?next=%2Freset-password") }
      );
      if (error) throw error;
      setMessage("If an account exists for this email, a password reset link has been sent.");
    } catch (error) {
      setMessage(error instanceof Error ? error.message : "Could not send the password reset email.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <form className="space-y-4" onSubmit={event => { event.preventDefault(); void login(); }}>
      <label className="block text-sm font-semibold" htmlFor="login-email">Email address</label>
      <input id="login-email" className="field" type="email" autoComplete="email" value={email}
        onChange={event => setEmail(event.target.value)} placeholder="you@example.com" required />
      <label className="block text-sm font-semibold" htmlFor="login-password">Password</label>
      <input id="login-password" className="field" type="password" autoComplete="current-password" value={password}
        onChange={event => setPassword(event.target.value)} required />
      <div className="flex justify-end">
        <button type="button" disabled={busy} className="text-sm font-semibold text-teal-700 hover:underline"
          onClick={() => void sendPasswordReset()}>Forgot password?</button>
      </div>
      <button type="submit" className="btn-primary w-full" disabled={busy || !email.trim() || !password}>
        {busy ? "Please wait…" : "Login"}
      </button>
      {message && <p role="status" aria-live="polite" className="rounded-lg bg-stone-100 p-3 text-sm text-slate-700">{message}</p>}
      <GoogleButton />
      <p className="border-t border-slate-200 pt-4 text-center text-sm text-slate-600">
        New to Demandly? <Link className="font-semibold text-teal-700 hover:underline" href="/register">Create account</Link>
      </p>
    </form>
  );
}
