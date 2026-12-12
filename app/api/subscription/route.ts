import { NextResponse } from "next/server";
import { requireUser } from "@/lib/server-auth";
import { razorpayX, serviceDb } from "@/lib/razorpay";

export async function POST() {
  const auth = await requireUser(["brand"]);
  if (auth.response) return auth.response;
  const plan = process.env.RAZORPAY_PLAN_ID;
  if (!plan) return NextResponse.json({ error: "Subscription plan is not configured." }, { status: 503 });
  const db = serviceDb();
  const { data: current } = await db.from("subscriptions").select("status,short_url").eq("user_id", auth.user!.id).maybeSingle();
  if (current?.status === "active") return NextResponse.json({ error: "Your subscription is already active." }, { status: 409 });
  if (current?.status === "created") return NextResponse.json({ url: current.short_url });
  try {
    const sub = await razorpayX("subscriptions", { plan_id: plan, total_count: 12, customer_notify: 1 }) as { id: string; short_url: string };
    const { error } = await db.from("subscriptions").upsert({ user_id: auth.user!.id, subscription_id: sub.id, short_url: sub.short_url, status: "created" });
    if (error) throw new Error("Could not save the subscription.");
    return NextResponse.json({ url: sub.short_url });
  } catch (e) {
    return NextResponse.json({ error: e instanceof Error ? e.message : "Subscription failed." }, { status: 502 });
  }
}
