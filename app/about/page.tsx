import Link from "next/link";
import { ArrowLeft, Store, Building2, ShieldCheck, ScanLine, Wallet, Boxes, BarChart3, LifeBuoy } from "lucide-react";
import { BrandMark } from "@/components/brand-mark";

export const metadata = { title: "About Demandly" };

const roles = [
  {
    icon: Store,
    title: "For retailers",
    points: [
      "Apply with your shop details. The Demandly team verifies the business before the workspace opens.",
      "See the stock assigned to your shop, with batch and expiry.",
      "Record each sale by scanning or entering the stock ID. It works offline and syncs when you are back online.",
      "Your margin on every sale is added to your wallet ledger. Once Demandly confirms the collection, it can be requested as a settlement.",
    ],
  },
  {
    icon: Building2,
    title: "For brands",
    points: [
      "List your products and see how your stock is spread across stores.",
      "The demand map and reports show where your products sell and where they sit unsold.",
      "Request settlements to your verified bank account and manage your subscription.",
    ],
  },
  {
    icon: ShieldCheck,
    title: "Demandly operations",
    points: [
      "Verifies retailers and brands before they can trade.",
      "Moves slow stock to stores where it is selling, and resolves disputes.",
      "Confirms collections and releases payouts.",
    ],
  },
];

export default function About() {
  return (
    <main className="mx-auto max-w-3xl px-4 py-6 md:py-10">
      <div className="flex items-center justify-between gap-3">
        <BrandMark />
        <Link href="/" className="inline-flex min-h-11 items-center gap-1.5 text-sm font-semibold text-teal-700"><ArrowLeft size={16} /> Back to app</Link>
      </div>

      <h1 className="mt-8 font-display text-3xl font-bold tracking-tight md:text-4xl">About Demandly</h1>
      <p className="mt-3 text-base leading-7 text-slate-600">
        Demandly is a demand-driven distribution network that connects local brands with neighbourhood retailers across India. Stock moves where demand lives: brands see what sells and where, and retailers get the products their customers actually buy.
      </p>

      <h2 className="mt-10 font-display text-xl font-bold">How it works</h2>
      <div className="mt-4 grid gap-4">
        {roles.map(({ icon: Icon, title, points }) => (
          <section key={title} className="card p-5">
            <div className="flex items-center gap-3">
              <span className="grid size-10 place-items-center rounded-xl bg-teal-50 text-teal-700"><Icon size={19} /></span>
              <h3 className="font-display text-base font-bold">{title}</h3>
            </div>
            <ul className="mt-4 space-y-2 text-sm leading-6 text-slate-600">
              {points.map((p) => <li key={p} className="flex gap-2"><span aria-hidden="true" className="mt-2 size-1.5 shrink-0 rounded-full bg-teal-600" />{p}</li>)}
            </ul>
          </section>
        ))}
      </div>

      <h2 className="mt-10 font-display text-xl font-bold">The sale-to-settlement flow</h2>
      <ol className="mt-4 grid gap-3 sm:grid-cols-2">
        {[
          [ScanLine, "1. Sale recorded", "The retailer records the sale. Stock reduces and the sale is stored permanently."],
          [Wallet, "2. Ledger updated", "Retailer margin and brand revenue are written to the ledger as pending entries."],
          [Boxes, "3. Collection confirmed", "Demandly confirms the collection for the sale. Those entries become available."],
          [BarChart3, "4. Settlement", "Retailers and brands request a settlement, and operations pay it out."],
        ].map(([Icon, title, body]: any) => (
          <li key={title} className="card flex gap-3 p-4">
            <span className="grid size-9 shrink-0 place-items-center rounded-lg bg-amber-50 text-amber-700"><Icon size={17} /></span>
            <div><p className="text-sm font-semibold">{title}</p><p className="mt-1 text-xs leading-5 text-slate-600">{body}</p></div>
          </li>
        ))}
      </ol>

      <h2 className="mt-10 font-display text-xl font-bold">Your data and records</h2>
      <p className="mt-3 text-sm leading-6 text-slate-600">
        Sales, wallet entries and audit logs cannot be edited or deleted after they are written, so the numbers you see stay trustworthy. You can only see your own business data. Account deletion needs identity verification and a review of open orders and disputes, so it is handled through a support request.
      </p>

      <div className="card mt-10 flex items-start gap-3 p-5">
        <span className="grid size-10 shrink-0 place-items-center rounded-xl bg-teal-50 text-teal-700"><LifeBuoy size={19} /></span>
        <div>
          <p className="font-display text-base font-bold">Need help?</p>
          <p className="mt-1 text-sm text-slate-600">Raise a request and the Demandly team will get back to you.</p>
          <Link href="/support" className="btn-primary mt-4 inline-flex items-center">Contact support</Link>
        </div>
      </div>
    </main>
  );
}
