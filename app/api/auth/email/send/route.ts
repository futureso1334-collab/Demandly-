import { NextResponse } from "next/server";
import { getServerSupabase } from "@/lib/server-auth";
import { getAuthRedirectBaseUrl } from "@/lib/auth-redirect";

export async function POST(req: Request) {
  try {
    const { email } = await req.json();
    const normalizedEmail = String(email ?? "").trim().toLowerCase();

    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(normalizedEmail)) {
      return NextResponse.json(
        { error: "Enter a valid email address." },
        { status: 400 }
      );
    }

    const fallbackOrigin = new URL(req.url).origin;
    const redirectBaseUrl = getAuthRedirectBaseUrl(fallbackOrigin);
    const supabase = await getServerSupabase();

    const { error } = await supabase.auth.signInWithOtp({
      email: normalizedEmail,
      options: {
        emailRedirectTo: `${redirectBaseUrl}/api/auth/callback`,
      },
    });

    if (error) {
      return NextResponse.json({ error: error.message }, { status: 502 });
    }

    return NextResponse.json({ ok: true });
  } catch (error) {
    return NextResponse.json(
      {
        error:
          error instanceof Error
            ? error.message
            : "Email authentication unavailable.",
      },
      { status: 503 }
    );
  }
}
