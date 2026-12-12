import { redirect } from "next/navigation";
import { requireUser } from "@/lib/server-auth";
import { serviceDb } from "@/lib/razorpay";

export const dynamic = "force-dynamic";
export default async function Demand() {
  const auth = await requireUser(["brand"]);
  if (auth.response) redirect("/login");
  const { data, error } = await serviceDb().from("sales")
    .select("quantity,retailers!inner(pincode),stock!inner(batches!inner(products!inner(name,brands!inner(user_id))))")
    .eq("stock.batches.products.brands.user_id", auth.user!.id)
    .gte("sold_at", new Date(Date.now() - 30 * 864e5).toISOString()).limit(5000);
  if (error) throw new Error("Unable to load demand data.");
  const cells = new Map<string, number>(), pins = new Set<string>(), names = new Set<string>();
  for (const s of data as any[]) {
    const pin = s.retailers.pincode, name = s.stock.batches.products.name;
    pins.add(pin); names.add(name);
    cells.set(`${name}|${pin}`, (cells.get(`${name}|${pin}`) ?? 0) + s.quantity);
  }
  const max = Math.max(1, ...cells.values());
  const total = (n: string) => [...pins].reduce((sum, p) => sum + (cells.get(`${n}|${p}`) ?? 0), 0);
  return <div className="space-y-3"><h1 className="text-xl font-bold">Demand heatmap (30 days, units sold)</h1>
    {!data.length ? <p>No sales in the last 30 days.</p> : <div className="card overflow-x-auto p-4"><table className="text-sm">
      <thead><tr><th className="text-left">Product (fastest first)</th>{[...pins].map(p => <th key={p} className="p-2">{p}</th>)}</tr></thead>
      <tbody>{[...names].sort((a, b) => total(b) - total(a)).map(n => <tr key={n}><th className="pr-3 text-left">{n}</th>
        {[...pins].map(p => { const v = cells.get(`${n}|${p}`) ?? 0; return <td key={p} className="p-2 text-center" style={{ background: `rgba(13,148,136,${v / max * 0.6})` }}>{v}</td>; })}</tr>)}</tbody>
    </table></div>}
  </div>;
}
