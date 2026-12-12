import { NextResponse } from "next/server";
import { getServerSupabase, requireUser, type AppRole } from "@/lib/server-auth";

export function json(data: unknown, status = 200) {
  return NextResponse.json(data, { status, headers: { "Cache-Control": "no-store" } });
}
export function bodyError(message: string, status = 400) { return json({ error: message }, status); }
export async function authClient() { return getServerSupabase(); }
export async function apiContext(roles?: AppRole[]) {
  const auth = await requireUser(roles);
  if (auth.response) return { context: null, response: auth.response };
  if (!auth.user || !auth.profile) return { context: null, response: json({ error: "Authentication required." }, 401) };
  return { context: { supabase: auth.supabase, user: auth.user, profile: auth.profile }, response: null };
}
export function parseError(error: unknown) { return error instanceof Error ? error.message : "The request could not be completed."; }
