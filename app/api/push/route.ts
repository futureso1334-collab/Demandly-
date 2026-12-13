import { NextResponse } from "next/server";
import { z } from "zod";
import { requireUser } from "@/lib/server-auth";
import { serviceDb } from "@/lib/razorpay";

const schema = z.object({ endpoint: z.url().startsWith("https://"), keys: z.object({ p256dh: z.string(), auth: z.string() }) });
export async function POST(req: Request) {
  const auth = await requireUser(["retailer", "brand", "admin"]);
  if (auth.response) return auth.response;
  const v = schema.safeParse(await req.json().catch(() => null));
  if (!v.success) return NextResponse.json({ error: "Invalid subscription." }, { status: 400 });
  const { error } = await serviceDb().from("push_subscriptions").upsert({ endpoint: v.data.endpoint, user_id: auth.user!.id, subscription: v.data });
  return error ? NextResponse.json({ error: "Could not save." }, { status: 500 }) : NextResponse.json({ ok: true });
}

const removeSchema = z.object({ endpoint: z.url() });
export async function DELETE(req: Request) {
  const auth = await requireUser(["retailer", "brand", "admin"]);
  if (auth.response) return auth.response;
  const v = removeSchema.safeParse(await req.json().catch(() => null));
  if (!v.success) return NextResponse.json({ error: "Invalid subscription." }, { status: 400 });
  const { error } = await serviceDb().from("push_subscriptions").delete().eq("endpoint", v.data.endpoint).eq("user_id", auth.user!.id);
  return error ? NextResponse.json({ error: "Could not remove." }, { status: 500 }) : NextResponse.json({ ok: true });
}
