import { createHmac, timingSafeEqual } from "node:crypto";
import { NextResponse } from "next/server";
import { serviceDb } from "@/lib/razorpay";

export async function POST(req: Request) {
  const secret = process.env.RAZORPAY_WEBHOOK_SECRET;
  if (!secret) return NextResponse.json({ error: "Not configured." }, { status: 503 });
  const raw = await req.text();
  const a = Buffer.from(req.headers.get("x-razorpay-signature") || "");
  const b = Buffer.from(createHmac("sha256", secret).update(raw).digest("hex"));
  if (a.length !== b.length || !timingSafeEqual(a, b)) return NextResponse.json({ error: "Invalid signature." }, { status: 401 });
  const { event, payload } = JSON.parse(raw);
  const sub = payload?.subscription?.entity;
  if (sub && String(event).startsWith("subscription.")) {
    const state = ["subscription.activated", "subscription.charged", "subscription.resumed"].includes(event) ? "active"
      : ["subscription.cancelled", "subscription.completed", "subscription.halted", "subscription.paused"].includes(event) ? event.split(".")[1] : null;
    if (!state) return NextResponse.json({ ok: true });
    // A late charge event must not revive a cancelled subscription.
    const { error } = await serviceDb().from("subscriptions").update({ status: state }).eq("subscription_id", sub.id).not("status", "in", "(cancelled,completed)");
    return error ? NextResponse.json({ error: "Update failed." }, { status: 500 }) : NextResponse.json({ ok: true });
  }
  const payout = payload?.payout?.entity;
  const status = event === "payout.processed" ? "paid" : ["payout.reversed", "payout.rejected", "payout.failed"].includes(event) ? "failed" : null;
  if (!status || !payout?.reference_id) return NextResponse.json({ ok: true });
  // A late "processed" event must not overwrite a failure.
  const { error } = await serviceDb().from("settlements")
    .update({ status, provider_reference: payout.id, processed_at: new Date().toISOString() })
    .eq("id", payout.reference_id).in("status", status === "paid" ? ["requested", "processing"] : ["requested", "processing", "paid"]);
  return error ? NextResponse.json({ error: "Update failed." }, { status: 500 }) : NextResponse.json({ ok: true });
}
