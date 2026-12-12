"use client";
import { useState, type FormEvent } from "react";

export default function PayoutAccount() {
  const [message, setMessage] = useState(""), [busy, setBusy] = useState(false);
  async function save(e: FormEvent<HTMLFormElement>) {
    e.preventDefault(); setBusy(true);
    const r = await fetch("/api/payout-account", { method: "POST", headers: { "Content-Type": "application/json" },
      body: JSON.stringify(Object.fromEntries(new FormData(e.currentTarget))) });
    const d = await r.json(); setMessage(r.ok ? "Bank account saved." : d.error); setBusy(false);
  }
  return <form onSubmit={save} className="card mx-auto max-w-md space-y-3 p-6">
    <h1 className="text-xl font-bold">Payout bank account</h1>
    <input className="field" name="name" aria-label="Account holder name" placeholder="Account holder name" required />
    <input className="field" name="ifsc" aria-label="IFSC" placeholder="IFSC" required />
    <input className="field" name="account_number" aria-label="Account number" placeholder="Account number" inputMode="numeric" required />
    <button className="btn-primary w-full" disabled={busy}>Save</button>
    {message && <p role="status">{message}</p>}
  </form>;
}
