"use client";
import { useEffect, useState } from "react";
import { Bell, BellOff } from "lucide-react";

type State = "off" | "on" | "busy" | "denied";
const JSON_HEADERS = { "Content-Type": "application/json" };

export function EnablePush() {
  const key = process.env.NEXT_PUBLIC_VAPID_PUBLIC_KEY;
  const [state, setState] = useState<State>("off");
  const [supported, setSupported] = useState(false);

  useEffect(() => {
    const ok = "serviceWorker" in navigator && "PushManager" in window && "Notification" in window;
    setSupported(ok);
    if (!ok) return;
    if (Notification.permission === "denied") { setState("denied"); return; }
    let live = true;
    navigator.serviceWorker.ready
      .then((reg) => reg.pushManager.getSubscription())
      .then((sub) => { if (live && sub) setState("on"); })
      .catch(() => {});
    return () => { live = false; };
  }, []);

  async function toggle() {
    if (state === "busy" || state === "denied") return;
    const previous = state;
    setState("busy");
    try {
      const reg = await navigator.serviceWorker.ready;
      const existing = await reg.pushManager.getSubscription();
      if (previous === "on") {
        if (existing) {
          const endpoint = existing.endpoint;
          await existing.unsubscribe();
          await fetch("/api/push", { method: "DELETE", headers: JSON_HEADERS, body: JSON.stringify({ endpoint }) }).catch(() => {});
        }
        setState("off");
        return;
      }
      if (!key) throw new Error("Alerts are not configured.");
      const permission = await Notification.requestPermission();
      if (permission !== "granted") { setState(permission === "denied" ? "denied" : "off"); return; }
      const sub = existing ?? (await reg.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: key }));
      const r = await fetch("/api/push", { method: "POST", headers: JSON_HEADERS, body: JSON.stringify(sub) });
      if (!r.ok) { await sub.unsubscribe().catch(() => {}); throw new Error("Could not save alerts."); }
      setState("on");
    } catch {
      setState(previous);
    }
  }

  if (!supported || !key) return null;
  const on = state === "on";
  const label = state === "busy" ? "Please wait…" : state === "denied" ? "Alerts blocked" : on ? "Alerts on" : "Enable alerts";
  return (
    <button
      type="button"
      role="switch"
      aria-checked={on}
      aria-label={on ? "Turn alerts off" : "Turn alerts on"}
      title={state === "denied" ? "Notifications are blocked in your browser settings" : undefined}
      disabled={state === "busy" || state === "denied"}
      onClick={() => void toggle()}
      className={`inline-flex min-h-10 items-center gap-1.5 whitespace-nowrap rounded-full px-3 text-xs font-semibold transition-colors disabled:opacity-60 ${on ? "bg-teal-600 text-white" : "border border-teal-200 bg-teal-50 text-teal-800"}`}
    >
      {on ? <Bell size={16} /> : <BellOff size={16} />}
      <span className="hidden sm:inline">{label}</span>
    </button>
  );
}
