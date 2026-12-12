import { NextResponse } from "next/server";
import { requireUser } from "@/lib/server-auth";
export async function GET() {
  const auth = await requireUser(["brand", "admin"]);
  if (auth.response) return auth.response;
  const { data, error } = await auth.supabase.from("sales").select("quantity,stock_id,sold_at").gte("sold_at", new Date(Date.now() - 30*86400000).toISOString());
  if (error) return NextResponse.json({ error: "Demand analytics are unavailable until sales data is available." }, { status: 503 });
  return NextResponse.json({ data: data ?? [] });
}
