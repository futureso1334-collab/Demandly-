import { NextResponse } from "next/server";
import { requireUser } from "@/lib/server-auth";
import { razorpayX, serviceDb } from "@/lib/razorpay";

export async function POST(_: Request, { params }: { params: Promise<{ id: string }> }) {
  const auth = await requireUser(["admin"]);
  if (auth.response) return auth.response;
  const { id } = await params;
  const account = process.env.RAZORPAYX_ACCOUNT_NUMBER;
  if (!account) return NextResponse.json({ error: "RazorpayX account is not configured." }, { status: 503 });
  const db = serviceDb();
  const { data: s } = await db.from("settlements").select("id,user_id,amount,status,provider_reference").eq("id", id).maybeSingle();
  if (!s || s.provider_reference || !["requested", "processing"].includes(s.status))
    return NextResponse.json({ error: "This settlement cannot be paid." }, { status: 409 });
  const { data: payee } = await db.from("payout_accounts").select("fund_account_id").eq("user_id", s.user_id).maybeSingle();
  if (!payee) return NextResponse.json({ error: "The user has not added a bank account." }, { status: 409 });
  await db.from("settlements").update({ status: "processing" }).eq("id", id).eq("status", "requested");
  try {
    // Same idempotency key on every retry, so Razorpay creates at most one payout.
    const payout = await razorpayX("payouts", { account_number: account, fund_account_id: payee.fund_account_id,
      amount: Math.round(Number(s.amount) * 100), currency: "INR", mode: Number(s.amount) > 500000 ? "NEFT" : "IMPS",
      purpose: "payout", queue_if_low_balance: true, reference_id: id }, { "X-Payout-Idempotency": id });
    await db.from("settlements").update({ provider_reference: payout.id }).eq("id", id);
    return NextResponse.json({ ok: true });
  } catch (e) {
    // Left as "processing": the outcome may be unknown, so funds stay reserved until retry or webhook.
    return NextResponse.json({ error: e instanceof Error ? e.message : "Payout failed." }, { status: 502 });
  }
}
