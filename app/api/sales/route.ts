import { NextResponse, after } from "next/server";
import { notifySale } from "@/lib/sale-notify";
import { requireUser } from "@/lib/server-auth";
export async function GET() {
  const auth = await requireUser(["retailer", "brand", "admin"]);
  if (auth.response) return auth.response;
  let query = auth.supabase.from("sales").select("id,stock_id,retailer_id,quantity,sale_price,retailer_margin,brand_revenue,platform_fee,sold_at,sync_status").order("sold_at", { ascending: false }).limit(200);
  if (auth.profile?.role === "retailer") {
    const { data: retailer } = await auth.supabase.from("retailers").select("id").eq("user_id", auth.user!.id).single();
    if (!retailer) return NextResponse.json({ error: "Retailer profile not found." }, { status: 409 });
    query = query.eq("retailer_id", retailer.id);
  }
  const { data, error } = await query;
  if (error) return NextResponse.json({ error: "Unable to load sales." }, { status: 503 });
  return NextResponse.json({ data: data ?? [] });
}
export async function POST(req: Request) {
  const auth = await requireUser(["retailer"]);
  if (auth.response) return auth.response;
  const body = await req.json().catch(() => null);
  if (!body || typeof body.stock_id !== "string" || !Number.isInteger(body.quantity) || body.quantity < 1 || typeof body.idempotency_key !== "string" || body.idempotency_key.length < 16) return NextResponse.json({ error: "Stock ID, positive whole quantity and idempotency key are required." }, { status: 400 });
  const { data, error } = await auth.supabase.rpc("record_sale", { p_stock_id: body.stock_id, p_quantity: body.quantity, p_idempotency_key: body.idempotency_key });
  if (error) return NextResponse.json({ error: error.message }, { status: 400 });
  const saleId = (data as { id?: string } | null)?.id;
  const email = auth.user!.email!;
  if (saleId) after(() => notifySale(saleId, email));
  return NextResponse.json({ sale: data }, { status: 201 });
}
