"use client";
import { useState } from "react";

export default function Subscription() {
  const [busy, setBusy] = useState(false), [error, setError] = useState("");
  async function subscribe() {
    setBusy(true);
    const r = await fetch("/api/subscription", { method: "POST" });
    const d = await r.json();
    if (r.ok) window.location.assign(d.url); else { setError(d.error); setBusy(false); }
  }
  return <div className="card mx-auto max-w-md space-y-3 p-6"><h1 className="text-xl font-bold">Brand subscription</h1>
    <p>You will see the price and billing period on Razorpay’s secure page before paying.</p>
    <button className="btn-primary w-full" disabled={busy} onClick={subscribe}>Continue to Razorpay</button>
    {error && <p role="alert">{error}</p>}</div>;
}
