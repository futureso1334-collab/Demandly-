import { notFound, redirect } from "next/navigation";
import { requireUser } from "@/lib/server-auth";
import { PrintButton } from "./print-button";

export default async function Invoice({ params }: { params: Promise<{ id: string }> }) {
  const auth = await requireUser(["brand", "retailer"]);
  if (auth.response) redirect("/login");
  const { id } = await params;
  const { data: s } = await auth.supabase!.from("settlements").select("id,amount,status,provider_reference,requested_at,processed_at")
    .eq("id", id).eq("user_id", auth.user!.id).maybeSingle();
  if (!s) notFound();
  const rows = [["Receipt no.", s.id], ["Account", auth.user!.email], ["Amount", `₹${s.amount}`], ["Status", s.status],
    ["Payment reference", s.provider_reference ?? "Not yet issued"], ["Requested", new Date(s.requested_at).toLocaleDateString("en-IN")]];
  return <main className="mx-auto max-w-lg space-y-3 p-6"><h1 className="text-xl font-bold">Demandly settlement receipt</h1>
    <dl>{rows.map(([k, v]) => <div key={k} className="flex justify-between gap-4 border-b py-2"><dt>{k}</dt><dd className="break-all">{v}</dd></div>)}</dl>
    <PrintButton /></main>;
}
