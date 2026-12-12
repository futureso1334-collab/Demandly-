import { createClient } from "@supabase/supabase-js";

/** Server only. Delivers a recorded sale to n8n and Resend; a delivered sale is never sent again. */
export async function notifySale(saleId: string, email: string) {
  const { NEXT_PUBLIC_SUPABASE_URL: url, SUPABASE_SERVICE_ROLE_KEY: key, N8N_SALE_WEBHOOK_URL: hook,
    DEMANDLY_WEBHOOK_SECRET: secret, RESEND_API_KEY: resend, RESEND_FROM: from } = process.env;
  if (!url || !key || !hook || !secret || !resend || !from) return console.error("Sale notification env is incomplete.");
  const db = createClient(url, key, { auth: { persistSession: false } });
  await db.from("processed_sales").upsert({ sale_id: saleId }, { onConflict: "sale_id", ignoreDuplicates: true });
  const stale = new Date(Date.now() - 60_000).toISOString();
  const { data: claim } = await db.from("processed_sales").update({ claimed_at: new Date().toISOString() })
    .eq("sale_id", saleId).is("delivered_at", null).or(`claimed_at.is.null,claimed_at.lt.${stale}`).select("sale_id");
  if (!claim?.length) return;

  async function send(target: string, headers: Record<string, string>, body: unknown) {
    for (let attempt = 1; attempt <= 3; attempt++) {
      try {
        const r = await fetch(target, { method: "POST", headers: { "Content-Type": "application/json", ...headers },
          body: JSON.stringify(body), signal: AbortSignal.timeout(5000) });
        if (r.ok) return;
      } catch { /* retried below */ }
      await new Promise(done => setTimeout(done, attempt * 500));
    }
    throw new Error(`Delivery failed: ${new URL(target).hostname}`);
  }

  try {
    await send(hook, { "x-webhook-secret": secret }, { event: "sale.completed", sale_id: saleId });
    await send("https://api.resend.com/emails", { Authorization: `Bearer ${resend}`, "Idempotency-Key": `sale-${saleId}` },
      { from, to: [email], subject: "Demandly sale recorded", text: `Your sale ${saleId} was recorded.` });
    await db.from("processed_sales").update({ delivered_at: new Date().toISOString() }).eq("sale_id", saleId);
  } catch (error) {
    console.error(error);
  }
}
