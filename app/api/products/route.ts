import { NextResponse } from "next/server";
import { requireUser } from "@/lib/server-auth";
export async function GET() {
  const auth = await requireUser(["retailer", "brand", "admin"]);
  if (auth.response) return auth.response;
  const query = auth.profile?.role === "brand"
    ? auth.supabase.from("products").select("id,brand_id,name,category,mrp,retailer_margin,image_url,shelf_life_days,barcode,created_at").eq("brand_id", (await auth.supabase.from("brands").select("id").eq("user_id", auth.user!.id).single()).data?.id ?? "")
    : auth.supabase.from("products").select("id,brand_id,name,category,mrp,retailer_margin,image_url,shelf_life_days,barcode,created_at");
  const { data, error } = await query.order("created_at", { ascending: false });
  if (error) return NextResponse.json({ error: "Unable to load products." }, { status: 503 });
  return NextResponse.json({ data: data ?? [] });
}
export async function POST(req: Request) {
  const auth = await requireUser(["brand", "admin"]);
  if (auth.response) return auth.response;
  const body = await req.json().catch(() => null);
  if (!body || typeof body.name !== "string" || body.name.trim().length < 2 || body.name.trim().length > 120 || !Number.isFinite(Number(body.mrp)) || Number(body.mrp) < 0 || !Number.isFinite(Number(body.retailer_margin ?? 0)) || Number(body.retailer_margin ?? 0) < 0 || Number(body.retailer_margin ?? 0) > 75 || (body.barcode != null && (typeof body.barcode !== "string" || body.barcode.trim().length > 128))) return NextResponse.json({ error: "Valid product name and non-negative MRP are required." }, { status: 400 });
  let brandId = body.brand_id;
  if (auth.profile?.role === "brand") {
    const { data } = await auth.supabase.from("brands").select("id,status").eq("user_id", auth.user!.id).single();
    if (data?.status !== "active") return NextResponse.json({ error: "Brand account must be verified before product management." }, { status: 403 });
    brandId = data?.id;
  }
  if (auth.profile?.role === "admin" && typeof brandId !== "string") return NextResponse.json({ error: "A valid brand_id is required for admin product creation." }, { status: 400 });
  if (!brandId && auth.profile?.role !== "admin") return NextResponse.json({ error: "Brand profile not found." }, { status: 409 });
  const { data, error } = await auth.supabase.from("products").insert({ brand_id: brandId, name: body.name.trim(), category: typeof body.category === "string" ? body.category.trim() : null, mrp: Number(body.mrp), retailer_margin: Number(body.retailer_margin ?? 0), shelf_life_days: body.shelf_life_days ? Number(body.shelf_life_days) : null, barcode: typeof body.barcode === "string" && body.barcode.trim() ? body.barcode.trim() : null }).select().single();
  if (error) return NextResponse.json({ error: error.message }, { status: 400 });
  return NextResponse.json({ data }, { status: 201 });
}
