"use client";
import { useState } from "react";

export function EnablePush() {
  const [label, setLabel] = useState("Enable alerts");
  async function enable() {
    try {
      const key = process.env.NEXT_PUBLIC_VAPID_PUBLIC_KEY;
      if (!key || (await Notification.requestPermission()) !== "granted") return setLabel("Alerts unavailable");
      const reg = await navigator.serviceWorker.ready;
      const sub = await reg.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: key });
      const r = await fetch("/api/push", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(sub) });
      setLabel(r.ok ? "Alerts on" : "Try again");
    } catch { setLabel("Alerts unavailable"); }
  }
  return <button type="button" className="text-xs font-semibold text-teal-700" onClick={() => void enable()}>{label}</button>;
}
