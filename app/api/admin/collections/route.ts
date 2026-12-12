import { NextResponse } from "next/server";
import { z } from "zod";
import { requireUser } from "@/lib/server-auth";
import { serviceDb } from "@/lib/razorpay";

export async function POST(req: Request) {
  const auth = await requireUser(["admin"]);
  if (auth.response) return auth.response;
  const v = z.object({ sale_id: z.uuid() }).safeParse(await req.json().catch(() => null));
  if (!v.success) return NextResponse.json({ error: "Invalid sale." }, { status: 400 });
  const db = serviceDb();
  const { error } = await db.from("sale_collections").upsert({ sale_id: v.data.sale_id, confirmed_by: auth.user!.id }, { onConflict: "sale_id", ignoreDuplicates: true });
  if (error) return NextResponse.json({ error: "Could not confirm collection." }, { status: 500 });
  await db.from("audit_logs").insert({ actor_id: auth.user!.id, action: "sale.collected", entity_table: "sales", entity_id: v.data.sale_id, metadata: {} });
  return NextResponse.json({ ok: true });
}
