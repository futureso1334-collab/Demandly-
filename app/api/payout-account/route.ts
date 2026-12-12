import { NextResponse } from "next/server";
import { z } from "zod";
import { requireUser } from "@/lib/server-auth";
import { razorpayX, serviceDb } from "@/lib/razorpay";

const schema = z.object({ name: z.string().trim().min(3).max(120), ifsc: z.string().trim().toUpperCase().regex(/^[A-Z]{4}0[A-Z0-9]{6}$/),
  account_number: z.string().trim().regex(/^\d{9,18}$/) });

export async function POST(req: Request) {
  const auth = await requireUser(["brand", "retailer"]);
  if (auth.response) return auth.response;
  const v = schema.safeParse(await req.json().catch(() => null));
  if (!v.success) return NextResponse.json({ error: "Check the account holder name, IFSC and account number." }, { status: 400 });
  try {
    const user = auth.user!;
    const contact = await razorpayX("contacts", { name: v.data.name, email: user.email, type: "vendor", reference_id: user.id });
    const fund = await razorpayX("fund_accounts", { contact_id: contact.id, account_type: "bank_account", bank_account: v.data });
    const { error } = await serviceDb().from("payout_accounts").upsert({ user_id: user.id, fund_account_id: fund.id });
    if (error) throw new Error("Could not save the payout account.");
    return NextResponse.json({ ok: true });
  } catch (e) {
    return NextResponse.json({ error: e instanceof Error ? e.message : "Request failed." }, { status: 400 });
  }
}
