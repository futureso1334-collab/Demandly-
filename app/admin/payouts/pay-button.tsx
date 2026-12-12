"use client";
import { useState } from "react";
import { useRouter } from "next/navigation";

export function PayButton({ id }: { id: string }) {
  const [busy, setBusy] = useState(false), [error, setError] = useState("");
  const router = useRouter();
  async function pay() {
    setBusy(true);
    const r = await fetch(`/api/admin/settlements/${id}/pay`, { method: "POST" });
    if (!r.ok) setError((await r.json()).error); else router.refresh();
    setBusy(false);
  }
  return <div><button className="btn-primary" disabled={busy} onClick={pay}>Pay</button>{error && <p role="alert">{error}</p>}</div>;
}
