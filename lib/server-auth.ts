import { createServerClient, type CookieOptions } from "@supabase/ssr";
import { cookies } from "next/headers";
import { NextResponse } from "next/server";

export type AppRole = "retailer" | "brand" | "admin";

export async function getServerSupabase() {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const key = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
  if (!url || !key) throw new Error("Supabase is not configured.");
  const cookieStore = await cookies();
  return createServerClient(url, key, {
    cookies: {
      getAll: () => cookieStore.getAll(),
      setAll: (values: { name: string; value: string; options: CookieOptions }[]) => {
        try { values.forEach(({ name, value, options }) => cookieStore.set(name, value, options)); } catch { /* Server components cannot write cookies. */ }
      },
    },
  });
}

export async function requireUser(roles?: AppRole[]) {
  let supabase;
  try { supabase = await getServerSupabase(); }
  catch { return { supabase: null, user: null, profile: null, response: NextResponse.json({ error: "Authentication service is not configured." }, { status: 503 }) }; }
  const { data: { user }, error } = await supabase.auth.getUser();
  if (error || !user) return { supabase, user: null, profile: null, response: NextResponse.json({ error: "Authentication required." }, { status: 401 }) };
  if (!user.email || !user.email_confirmed_at) return { supabase, user, profile: null, response: NextResponse.json({ error: "A verified email address is required." }, { status: 403 }) };
  const { data: profile, error: profileError } = await supabase.from("profiles").select("id,role,name,email,phone").eq("id", user.id).maybeSingle();
  if (profileError) return { supabase, user, profile: null, response: NextResponse.json({ error: "Unable to load account permissions." }, { status: 503 }) };
  if (!profile || !roles?.includes(profile.role as AppRole) && roles?.length) return { supabase, user, profile, response: NextResponse.json({ error: "You are not authorized to perform this action." }, { status: 403 }) };
  return { supabase, user, profile, response: null };
}

export function apiError(error: unknown, fallback = "Request could not be completed.") {
  const message = error instanceof Error ? error.message : fallback;
  return NextResponse.json({ error: message }, { status: 400 });
}
