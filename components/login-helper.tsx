"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { getSupabase } from "@/lib/supabase";
import { getAuthRedirectBaseUrl } from "@/lib/auth-redirect";

type Mode = "login" | "signup" | "forgot" | "phone";

function getAuthRedirectUrl(path: string): string {
  const fallbackOrigin =
    typeof window !== "undefined" ? window.location.origin : undefined;

  return `${getAuthRedirectBaseUrl(fallbackOrigin)}${path}`;
}

export function AuthLogin() {
  const [mode, setMode] = useState<Mode>("login");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [phone, setPhone] = useState("+91");
  const [token, setToken] = useState("");
  const [sent, setSent] = useState(false);
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState("");
  const router = useRouter();

  function changeMode(next: Mode) {
    setMode(next);
    setMessage("");
    setSent(false);
    setToken("");
    setPassword("");
    setConfirmPassword("");
  }

  async function googleLogin() {
    setBusy(true);
    setMessage("");
    try {
      const { error } = await getSupabase().auth.signInWithOAuth({
        provider: "google",
        options: {
          redirectTo: getAuthRedirectUrl("/api/auth/callback?next=%2Fonboarding"),
          queryParams: { prompt: "select_account" },
        },
      });
      if (error) throw error;
    } catch (e) {
      setMessage(e instanceof Error ? e.message : "Google sign-in failed.");
      setBusy(false);
    }
  }

  async function emailLogin() {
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
    } catch (e) {
      setMessage(e instanceof Error ? e.message : "Sign-in failed.");
    } finally {
      setBusy(false);
    }
  }

  async function createAccount() {
    if (password.length < 8) {
      setMessage("Password must contain at least 8 characters.");
      return;
    }
    if (password !== confirmPassword) {
      setMessage("Passwords do not match.");
      return;
    }
    setBusy(true);
    setMessage("");
    try {
      const { data, error } = await getSupabase().auth.signUp({
        email: email.trim().toLowerCase(),
        password,
        options: {
          emailRedirectTo: getAuthRedirectUrl("/api/auth/callback?next=%2Fonboarding"),
        },
      });
      if (error) throw error;
      if (data.session) {
        router.replace("/onboarding");
        router.refresh();
      } else {
        setMessage("Account created. Please check your email and verify your account before signing in.");
      }
    } catch (e) {
      setMessage(e instanceof Error ? e.message : "Account creation failed.");
    } finally {
      setBusy(false);
    }
  }

  async function resetEmail() {
    setBusy(true);
    setMessage("");
    try {
      const { error } = await getSupabase().auth.resetPasswordForEmail(
        email.trim().toLowerCase(),
        {
          redirectTo: getAuthRedirectUrl("/api/auth/callback?next=%2Freset-password"),
        }
      );
      if (error) throw error;
      setMessage("If an account exists for this email, a password reset link has been sent.");
    } catch (e) {
      setMessage(e instanceof Error ? e.message : "Could not send reset email.");
    } finally {
      setBusy(false);
    }
  }

  async function sendPhoneCode() {
    setBusy(true);
    setMessage("");
    try {
      const { error } = await getSupabase().auth.signInWithOtp({
        phone: phone.trim(),
        options: { shouldCreateUser: true },
      });
      if (error) throw error;
      setSent(true);
      setMessage("SMS code sent. Enter the verification code.");
    } catch (e) {
      setMessage(e instanceof Error ? e.message : "Could not send SMS code.");
    } finally {
      setBusy(false);
    }
  }

  async function verifyPhone() {
    setBusy(true);
    setMessage("");
    try {
      const { error } = await getSupabase().auth.verifyOtp({
        phone: phone.trim(),
        token: token.trim(),
        type: "sms",
      });
      if (error) throw error;
      router.replace("/onboarding");
      router.refresh();
    } catch (e) {
      setMessage(e instanceof Error ? e.message : "Phone verification failed.");
    } finally {
      setBusy(false);
    }
  }

  const buttonClass = "btn-primary w-full";
  const secondaryClass = "w-full rounded-lg border border-slate-300 py-3 text-sm font-semibold hover:bg-slate-50 disabled:opacity-50";

  return (
    <div className="space-y-4">
      {mode !== "phone" && (
        <>
          <button type="button" className={secondaryClass} disabled={busy} onClick={googleLogin}>
            <span className="mr-2" aria-hidden="true">G</span>
            Continue with Google
          </button>
          {mode !== "forgot" && (
            <div className="flex items-center gap-3 text-xs text-slate-400">
              <span className="h-px flex-1 bg-slate-200" /> OR <span className="h-px flex-1 bg-slate-200" />
            </div>
          )}
        </>
      )}

      {mode === "phone" ? (
        <>
          <label className="block text-sm font-semibold">Phone number</label>
          <input className="field" type="tel" autoComplete="tel" value={phone}
            onChange={e => setPhone(e.target.value)} placeholder="+919876543210" />
          {sent && <>
            <label className="block text-sm font-semibold">SMS verification code</label>
            <input className="field" inputMode="numeric" autoComplete="one-time-code"
              value={token} onChange={e => setToken(e.target.value)} placeholder="Enter OTP" />
          </>}
          <button type="button" className={buttonClass} disabled={busy || (sent && !token.trim())}
            onClick={sent ? verifyPhone : sendPhoneCode}>
            {busy ? "Please wait…" : sent ? "Verify and sign in" : "Send SMS code"}
          </button>
        </>
      ) : (
        <>
          <label className="block text-sm font-semibold">Email address</label>
          <input className="field" type="email" autoComplete="email" value={email}
            onChange={e => setEmail(e.target.value)} placeholder="you@gmail.com" required />

          {mode !== "forgot" && <>
            <label className="block text-sm font-semibold">Password</label>
            <input className="field" type="password"
              autoComplete={mode === "signup" ? "new-password" : "current-password"}
              value={password} onChange={e => setPassword(e.target.value)}
              placeholder="At least 8 characters" required />
          </>}

          {mode === "signup" && <>
            <label className="block text-sm font-semibold">Confirm password</label>
            <input className="field" type="password" autoComplete="new-password"
              value={confirmPassword} onChange={e => setConfirmPassword(e.target.value)}
              placeholder="Re-enter password" required />
          </>}

          {mode === "login" && (
            <button type="button" className="block text-right text-sm text-teal-700 hover:underline"
              onClick={() => changeMode("forgot")}>Forgot password?</button>
          )}

          <button type="button" className={buttonClass} disabled={busy || !email.trim() ||
            (mode !== "forgot" && !password) || (mode === "signup" && !confirmPassword)}
            onClick={mode === "login" ? emailLogin : mode === "signup" ? createAccount : resetEmail}>
            {busy ? "Please wait…" : mode === "login" ? "Sign In" :
              mode === "signup" ? "Create Account" : "Send Password Reset Email"}
          </button>
        </>
      )}

      {message && <p role="status" aria-live="polite"
        className="rounded-lg bg-stone-100 p-3 text-sm text-slate-700">{message}</p>}

      <div className="border-t border-slate-200 pt-4 text-center text-sm">
        {mode === "login" && <>
          <button type="button" className="text-teal-700 font-semibold" onClick={() => changeMode("signup")}>Create Account</button>
          <span className="mx-2 text-slate-400">·</span>
          <button type="button" className="text-teal-700 font-semibold" onClick={() => changeMode("phone")}>Use Phone OTP</button>
        </>}
        {mode === "signup" && <button type="button" className="text-teal-700 font-semibold" onClick={() => changeMode("login")}>Already have an account? Sign in</button>}
        {mode === "forgot" && <button type="button" className="text-teal-700 font-semibold" onClick={() => changeMode("login")}>Back to sign in</button>}
        {mode === "phone" && <button type="button" className="text-teal-700 font-semibold" onClick={() => changeMode("login")}>Back to email or Google login</button>}
      </div>

      <p className="text-center text-xs text-slate-500">
        Authentication is securely provided by Supabase. Business permissions are verified separately.
      </p>
    </div>
  );
}
