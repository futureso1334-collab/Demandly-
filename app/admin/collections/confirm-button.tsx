"use client";
import { useState } from "react";
import { useRouter } from "next/navigation";

export function ConfirmButton({ id }: { id: string }) {
  const [busy, setBusy] = useState(false), [error, setError] = useState("");
  const router = useRouter();
  async function confirmCollection() {
    setBusy(true);
    const r = await fetch("/api/admin/collections", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ sale_id: id }) });
    if (!r.ok) setError((await r.json()).error); else router.refresh();
    setBusy(false);
  }
  return <div><button className="btn-primary" disabled={busy} onClick={confirmCollection}>Money received</button>{error && <p role="alert">{error}</p>}</div>;
}
