import { NextResponse } from "next/server";
import { requireUser } from "@/lib/server-auth";
export async function GET() {
  const auth = await requireUser(["admin"]);
  if (auth.response) return auth.response;
  const [retailers, brands, stock, disputes] = await Promise.all([
    auth.supabase.from("retailers").select("id", { count: "exact", head: true }),
    auth.supabase.from("brands").select("id", { count: "exact", head: true }),
    auth.supabase.from("stock").select("quantity", { count: "exact" }),
    auth.supabase.from("disputes").select("id", { count: "exact", head: true }).in("status", ["open", "investigating"]),
  ]);
  const errors = [retailers.error, brands.error, stock.error, disputes.error].filter(Boolean);
  if (errors.length) return NextResponse.json({ error: "Unable to load admin analytics." }, { status: 503 });
  return NextResponse.json({ retailers: retailers.count ?? 0, brands: brands.count ?? 0, stock_rows: stock.count ?? 0, open_disputes: disputes.count ?? 0 });
}
