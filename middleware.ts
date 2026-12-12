import { createServerClient, type CookieOptions } from "@supabase/ssr";
import { NextResponse, type NextRequest } from "next/server";
export async function middleware(request: NextRequest) {
  const mutating = ["POST", "PUT", "PATCH", "DELETE"].includes(request.method);
  const isWebhook = request.nextUrl.pathname.startsWith("/api/webhooks/");
  if (request.nextUrl.pathname.startsWith("/api/") && mutating && !isWebhook) {
    const origin = request.headers.get("origin");
    let sameOrigin = false;
    try { sameOrigin = Boolean(origin) && new URL(origin!).origin === request.nextUrl.origin; } catch { sameOrigin = false; }
    if (!sameOrigin) {
      return NextResponse.json({ error: "Cross-origin request rejected." }, { status: 403 });
    }
  }
  let response = NextResponse.next({ request });
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const key = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
  if (!url || !key) return response;
  const supabase = createServerClient(url, key, {
    cookies: {
      getAll: () => request.cookies.getAll(),
      setAll(values: { name: string; value: string; options: CookieOptions }[]) {
        values.forEach(({ name, value }) => request.cookies.set(name, value));
        response = NextResponse.next({ request });
        values.forEach(({ name, value, options }) => response.cookies.set(name, value, options));
      },
    },
  });
  await supabase.auth.getUser();
  return response;
}
export const config = { matcher: ["/((?!_next/static|_next/image|favicon.ico|sw.js|icons/).*)"] };
