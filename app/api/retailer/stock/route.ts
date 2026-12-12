import { NextResponse } from "next/server";
import { requireUser } from "@/lib/server-auth";
export async function GET() {
  const auth = await requireUser(["retailer"]);
  if (auth.response) return auth.response;
  const { data: retailer, error: retailerError } = await auth.supabase.from("retailers").select("id").eq("user_id", auth.user!.id).single();
  if (retailerError || !retailer) return NextResponse.json({ error: "Retailer profile not found." }, { status: 409 });
  const { data, error } = await auth.supabase.from("stock").select("id,quantity,status,batch_id,batches(id,batch_number,expiry_date,products(id,name,category,mrp,retailer_margin,brand_id,barcode))").eq("retailer_id", retailer.id).order("received_at", { ascending: false });
  if (error) return NextResponse.json({ error: "Unable to load retailer stock." }, { status: 503 });
  return NextResponse.json({ data: data ?? [] });
}
