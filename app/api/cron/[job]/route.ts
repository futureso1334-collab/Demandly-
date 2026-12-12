import { timingSafeEqual } from "node:crypto";
import { NextResponse } from "next/server";
import { once } from "@/lib/automation";
import { serviceDb } from "@/lib/razorpay";
import { notifySale } from "@/lib/sale-notify";

export const maxDuration = 60;

export async function POST(req: Request, { params }: { params: Promise<{ job: string }> }) {
  const a = Buffer.from(req.headers.get("x-webhook-secret") || ""), b = Buffer.from(process.env.DEMANDLY_WEBHOOK_SECRET || "");
  if (!b.length || a.length !== b.length || !timingSafeEqual(a, b)) return NextResponse.json({ error: "Unauthorized." }, { status: 401 });
  const { job } = await params;
  const db = serviceDb(), today = new Date().toISOString().slice(0, 10);
  let sent = 0;
  if (job === "low-stock") {
    const { data, error } = await db.from("stock").select("id,quantity,retailers(user_id),batches(products(name))").eq("status", "available").lte("quantity", 5).limit(500);
    if (error) return NextResponse.json({ error: error.message }, { status: 500 });
    for (const s of (data ?? []) as any[]) if (s.retailers) sent += await once(`low:${s.id}:${today}`, s.retailers.user_id, "Low stock", `${s.batches?.products?.name ?? "A product"}: ${s.quantity} left.`);
  } else if (job === "daily-report") {
    const { data, error } = await db.from("transactions").select("user_id,amount").gte("created_at", new Date(Date.now() - 864e5).toISOString()).limit(10000);
    if (error) return NextResponse.json({ error: error.message }, { status: 500 });
    const totals = new Map<string, number>();
    for (const t of data ?? []) totals.set(t.user_id, (totals.get(t.user_id) ?? 0) + Number(t.amount));
    for (const [user, total] of totals) sent += await once(`daily:${user}:${today}`, user, "Demandly daily report", `Ledger earnings in the last 24 hours: ₹${total.toFixed(2)}`);
  } else if (job === "reallocation") {
    const { data, error } = await db.rpc("reallocation_candidates");
    if (error) return NextResponse.json({ error: error.message }, { status: 500 });
    const { data: admins } = await db.from("profiles").select("id").eq("role", "admin");
    if (data?.length) for (const admin of admins ?? []) sent += await once(`realloc:${admin.id}:${today}`, admin.id, "Reallocation suggestions",
      data.map((r: any) => `Move ${r.product} from ${r.from_store} to ${r.to_store} (${r.quantity} unsold)`).join("\n"));
  } else if (job === "notices") {
    const since = new Date(Date.now() - 7 * 864e5).toISOString();
    const paid = await db.from("settlements").select("id,user_id,amount,status").in("status", ["paid", "failed"]).gte("processed_at", since);
    const disputes = await db.from("disputes").select("id,status,resolution,retailers(user_id)").gte("created_at", new Date(Date.now() - 90 * 864e5).toISOString()).neq("status", "open");
    if (paid.error || disputes.error) return NextResponse.json({ error: "Query failed." }, { status: 500 });
    for (const s of paid.data) sent += await once(`settle:${s.id}:${s.status}`, s.user_id, `Settlement ${s.status}`, `Your settlement of ₹${s.amount} is ${s.status}.`);
    for (const d of disputes.data as any[]) if (d.retailers) sent += await once(`dispute:${d.id}:${d.status}`, d.retailers.user_id, "Dispute update", d.resolution || `Status: ${d.status}`);
  } else if (job === "retry-sales") {
    const { data } = await db.from("processed_sales").select("sale_id,sales(retailers(user_id))").is("delivered_at", null).limit(20);
    for (const row of (data ?? []) as any[]) {
      const { data: p } = await db.from("profiles").select("email").eq("id", row.sales?.retailers?.user_id).maybeSingle();
      if (p?.email) { await notifySale(row.sale_id, p.email); sent++; }
    }
  } else return NextResponse.json({ error: "Unknown job." }, { status: 404 });
  return NextResponse.json({ ok: true, processed: sent });
}
