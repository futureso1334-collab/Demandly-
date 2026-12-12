import { redirect } from "next/navigation";
import { requireUser } from "@/lib/server-auth";
import { serviceDb } from "@/lib/razorpay";
import { ConfirmButton } from "./confirm-button";

export const dynamic = "force-dynamic";
export default async function Collections() {
  if ((await requireUser(["admin"])).response) redirect("/login");
  const db = serviceDb();
  const [sales, done] = await Promise.all([
    db.from("sales").select("id,sale_price,sold_at").order("sold_at", { ascending: false }).limit(1000),
    db.from("sale_collections").select("sale_id").order("confirmed_at", { ascending: false }).limit(1000),
  ]);
  if (sales.error || done.error) throw new Error("Unable to load collections.");
  const collected = new Set(done.data.map(d => d.sale_id));
  const open = sales.data.filter(s => !collected.has(s.id));
  return <div className="space-y-3"><h1 className="text-xl font-bold">Confirm collections</h1>
    {!open.length && <p>Nothing to confirm.</p>}
    {open.map(s => <div key={s.id} className="card flex items-center justify-between p-4"><span>₹{s.sale_price} · {new Date(s.sold_at).toLocaleDateString("en-IN")}</span><ConfirmButton id={s.id} /></div>)}
  </div>;
}
