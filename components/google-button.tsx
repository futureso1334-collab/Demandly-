"use client";
import { useState } from "react";
import { getSupabase } from "@/lib/supabase";
import { getAuthRedirectUrl } from "@/lib/auth-redirect";

export function GoogleButton() {
  const [error, setError] = useState("");
  async function signIn() {
    try {
      const { error } = await getSupabase().auth.signInWithOAuth({ provider: "google",
        options: { redirectTo: getAuthRedirectUrl("/api/auth/callback?next=%2Fonboarding") } });
      if (error) throw error;
    } catch (e) { setError(e instanceof Error ? e.message : "Google sign-in failed."); }
  }
  return (<>
    <button type="button" className="w-full rounded-lg border border-slate-300 p-3 text-sm font-semibold" onClick={() => void signIn()}>Continue with Google</button>
    {error && <p role="alert" className="text-sm text-red-600">{error}</p>}
  </>);
}
