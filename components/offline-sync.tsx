"use client";
import { useEffect, useState } from "react";

const KEY = "demandly-sale-queue";
type Sale = { stock_id: string; quantity: number; idempotency_key: string };
const read = (): Sale[] => { try { return JSON.parse(localStorage.getItem(KEY) || "[]"); } catch { return []; } };

export function queueSale(sale: Sale) {
  localStorage.setItem(KEY, JSON.stringify([...read().filter(s => s.idempotency_key !== sale.idempotency_key), sale]));
  window.dispatchEvent(new Event("sale-queued"));
}

export function OfflineSync() {
  const [pending, setPending] = useState(0), [rejected, setRejected] = useState("");
  useEffect(() => {
    let running = false;
    async function flush() {
      setPending(read().length);
      if (running || !navigator.onLine) return;
      running = true;
      for (const sale of read()) {
        try {
          const r = await fetch("/api/sales", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(sale) });
          if (!r.ok && r.status !== 400) break; // keep for later (signed out or server down)
          if (!r.ok) setRejected((await r.json()).error);
          localStorage.setItem(KEY, JSON.stringify(read().filter(s => s.idempotency_key !== sale.idempotency_key)));
        } catch { break; }
      }
      running = false;
      setPending(read().length);
    }
    void flush();
    const timer = setInterval(flush, 30000);
    window.addEventListener("online", flush);
    window.addEventListener("sale-queued", flush);
    return () => { clearInterval(timer); window.removeEventListener("online", flush); window.removeEventListener("sale-queued", flush); };
  }, []);
  if (!pending && !rejected) return null;
  return <p role="status" className="mb-3 rounded-lg bg-amber-100 p-3 text-sm text-amber-900">
    {pending > 0 && `${pending} sale(s) waiting to sync. `}{rejected && `A queued sale was rejected: ${rejected}`}
  </p>;
}
