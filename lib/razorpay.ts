import { createClient } from "@supabase/supabase-js";

export const serviceDb = () => createClient(process.env.NEXT_PUBLIC_SUPABASE_URL!, process.env.SUPABASE_SERVICE_ROLE_KEY!, { auth: { persistSession: false } });

export async function razorpayX(path: string, body: unknown, headers: Record<string, string> = {}) {
  const { RAZORPAY_KEY_ID: id, RAZORPAY_KEY_SECRET: secret } = process.env;
  if (!id || !secret) throw new Error("Razorpay keys are not configured.");
  const r = await fetch(`https://api.razorpay.com/v1/${path}`, { method: "POST", signal: AbortSignal.timeout(15000),
    headers: { "Content-Type": "application/json", Authorization: `Basic ${Buffer.from(`${id}:${secret}`).toString("base64")}`, ...headers },
    body: JSON.stringify(body) });
  const data = await r.json();
  if (!r.ok) throw Object.assign(new Error(data?.error?.description || "Razorpay request failed."), { status: r.status });
  return data as { id: string; status?: string };
}
