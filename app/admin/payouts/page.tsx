import { redirect } from "next/navigation";
import { requireUser } from "@/lib/server-auth";
import { serviceDb } from "@/lib/razorpay";
import { PayButton } from "./pay-button";

export const dynamic = "force-dynamic";
export default async function Payouts() {
  if ((await requireUser(["admin"])).response) redirect("/login");
  const { data, error } = await serviceDb().from("settlements").select("id,amount,status")
    .in("status", ["requested", "processing"]).is("provider_reference", null).order("requested_at");
  if (error) throw new Error("Unable to load payouts.");
  return <div className="space-y-3"><h1 className="text-xl font-bold">Pending payouts</h1>
    {!data?.length && <p>No pending payouts.</p>}
    {data?.map(s => <div key={s.id} className="card flex items-center justify-between p-4"><span>₹{s.amount} · {s.status}</span><PayButton id={s.id} /></div>)}
  </div>;
}
