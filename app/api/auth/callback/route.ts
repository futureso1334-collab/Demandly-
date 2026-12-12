import { NextResponse } from "next/server";
import { getServerSupabase } from "@/lib/server-auth";
import { getAuthRedirectBaseUrl } from "@/lib/auth-redirect";

function safeNextPath(next: string | null): string {
  if (!next || !next.startsWith("/") || next.startsWith("//") || next.includes("\\")) return "/";
  try {
    const parsed = new URL(next, "https://demandly.invalid");
    if (parsed.origin !== "https://demandly.invalid") return "/";
    return `${parsed.pathname}${parsed.search}${parsed.hash}`;
  } catch {
    return "/";
  }
}

export async function GET(request: Request) {
  const requestUrl = new URL(request.url);
  const code = requestUrl.searchParams.get("code");
  const baseUrl = getAuthRedirectBaseUrl();
  const next = safeNextPath(requestUrl.searchParams.get("next"));

  if (code) {
    const supabase = await getServerSupabase();
    const { error } = await supabase.auth.exchangeCodeForSession(code);
    if (!error) return NextResponse.redirect(new URL(next, baseUrl));
  }

  return NextResponse.redirect(new URL("/login?error=link_invalid_or_expired", baseUrl));
}
