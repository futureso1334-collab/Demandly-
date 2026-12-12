import webpush from "web-push";
import { serviceDb } from "@/lib/razorpay";

export async function sendToUser(userId: string, title: string, message: string) {
  const db = serviceDb();
  const { data: user } = await db.from("profiles").select("email").eq("id", userId).single();
  const { RESEND_API_KEY: key, RESEND_FROM: from, NEXT_PUBLIC_VAPID_PUBLIC_KEY: pub, VAPID_PRIVATE_KEY: priv, NEXT_PUBLIC_APP_URL: app } = process.env;
  if (!key || !from) throw new Error("Resend is not configured.");
  if (user?.email) {
    const r = await fetch("https://api.resend.com/emails", { method: "POST", signal: AbortSignal.timeout(5000),
      headers: { "Content-Type": "application/json", Authorization: `Bearer ${key}` },
      body: JSON.stringify({ from, to: [user.email], subject: title, text: message }) });
    if (!r.ok) throw new Error("Email delivery failed.");
  }
  await db.from("notifications").insert({ user_id: userId, title, message });
  if (!pub || !priv || !app) return;
  webpush.setVapidDetails(app, pub, priv);
  const { data: subs } = await db.from("push_subscriptions").select("endpoint,subscription").eq("user_id", userId);
  for (const s of subs ?? []) {
    try { await webpush.sendNotification(s.subscription, JSON.stringify({ title, message })); }
    catch (e) {
      if ([404, 410].includes((e as { statusCode?: number }).statusCode ?? 0)) await db.from("push_subscriptions").delete().eq("endpoint", s.endpoint);
    }
  }
}

/** Sends at most once per key; a failed send is released so the next run retries it. */
export async function once(key: string, userId: string, title: string, message: string) {
  const db = serviceDb();
  const { error } = await db.from("automation_log").insert({ key });
  if (error) return 0;
  try { await sendToUser(userId, title, message); return 1; }
  catch (e) { console.error(e); await db.from("automation_log").delete().eq("key", key); return 0; }
}
