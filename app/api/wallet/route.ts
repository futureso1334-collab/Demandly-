import { NextResponse } from "next/server";
import { requireUser } from "@/lib/server-auth";
export async function GET() {
  const auth = await requireUser(["retailer", "brand", "admin"]);
  if (auth.response) return auth.response;
  const { data, error } = await auth.supabase.from("transactions").select("id,type,amount,status,reference_id,created_at").eq("user_id", auth.user!.id).order("created_at", { ascending: false }).limit(200);
  if (error) return NextResponse.json({ error: "Unable to load wallet ledger." }, { status: 503 });
  const rows = data ?? [];
  const total = rows.reduce((sum, row) => sum + Number(row.amount), 0);
  return NextResponse.json({ transactions: rows, ledger_net: total, currency: "INR" });
}
