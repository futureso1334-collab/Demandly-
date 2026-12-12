"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { getSupabase } from "@/lib/supabase";
import { BrandMark } from "@/components/brand-mark";

export default function ResetPasswordPage() {
  const [password, setPassword] = useState("");
  const [confirm, setConfirm] = useState("");
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState("");
  const router = useRouter();

  async function updatePassword() {
    if (password.length < 10 || !/[A-Za-z]/.test(password) || !/\d/.test(password)) {
      setMessage("Use at least 10 characters, including at least one letter and one number.");
      return;
    }
    if (password !== confirm) {
      setMessage("Passwords do not match.");
      return;
    }
    setBusy(true);
    setMessage("");
    try {
      const { error } = await getSupabase().auth.updateUser({ password });
      if (error) throw error;
      setMessage("Password updated successfully. Please sign in.");
      await getSupabase().auth.signOut();
      router.replace("/login?password_updated=true");
      router.refresh();
    } catch (e) {
      setMessage(e instanceof Error ? e.message : "Password update failed. Request a new reset link.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <main className="grid min-h-screen place-items-center p-6">
      <div className="w-full max-w-md">
        <BrandMark />
        <h1 className="mt-8 font-display text-3xl font-bold">Reset your password</h1>
        <p className="mt-2 text-sm text-slate-500">Choose a new password for your Demandly account.</p>
        <div className="card mt-6 space-y-4 p-6">
          <label className="block text-sm font-semibold">New password</label>
          <input className="field" type="password" autoComplete="new-password"
            value={password} onChange={e => setPassword(e.target.value)} />
          <label className="block text-sm font-semibold">Confirm new password</label>
          <input className="field" type="password" autoComplete="new-password"
            value={confirm} onChange={e => setConfirm(e.target.value)} />
          {message && <p role="status" className="rounded-lg bg-stone-100 p-3 text-sm">{message}</p>}
          <button type="button" className="btn-primary w-full" disabled={busy || !password || !confirm}
            onClick={updatePassword}>{busy ? "Updating…" : "Update password"}</button>
        </div>
      </div>
    </main>
  );
}
