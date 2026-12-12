# Demandly

**Stock moves where demand lives.** Demandly is a mobile-first, demand-driven distribution PWA for local brands and kirana retailers in India.

## What's included

- Next.js 15 App Router + TypeScript + Tailwind CSS v4
- Responsive retailer, brand and admin workspaces
- Demo authentication entry point, onboarding and role-specific navigation
- Consignment stock, scan sale flow, margin split, wallets, orders and dispute workflows
- Recharts sell-through and demand visualisations
- Supabase client foundation and SQL schema with role-aware RLS
- Installable PWA manifest, service worker, offline fallback and offline sale queue
- API routes with demo-mode responses and n8n webhook integration points
- English UI with Telugu language toggle placeholder

## Run locally

```bash
npm install
cp .env.example .env.local
npm run dev
```

Open [http://localhost:3000](http://localhost:3000). Demo login is available for Retailer, Brand and Admin without environment variables. Use `123456` as the demo OTP when testing the OTP endpoints.

Type-check and production build:

```bash
npm run typecheck
npm run build
npm start
```

## Supabase setup

1. Create a Supabase project.
2. Add `NEXT_PUBLIC_SUPABASE_URL` and `NEXT_PUBLIC_SUPABASE_ANON_KEY` to `.env.local`.
3. Run `supabase/migrations/001_initial_schema.sql` in the Supabase SQL editor.
4. Run `supabase/seed.sql` to load the Hyderabad sample network and demo Auth users. Seeded users use `DemandlyDemo!2026`; the UI demo role switch does not require these credentials.
5. Enable Phone Auth for retailer OTP and Email/Password for brand/admin in Supabase Auth.
6. Configure redirect URLs for localhost and your Vercel domain.

The app intentionally keeps a demo data path when Supabase environment variables are absent. The included API route handlers are demonstrators; connect the handlers to Supabase queries and authenticated user claims before using the platform with real inventory or payments. Never expose the service role key to the browser.

## Demo workspaces

- Retailer: stock, scan sale, wallet, orders and support.
- Brand: catalogue, distribution, demand, reports and settlements.
- Admin: network overview, retailer and brand lists, stock reallocation, disputes and platform settings.

Demo sales use the sample catalogue product codes, for example `MM-RCB-001`, `DS-MP-005` and `PH-AVG-003`. Sale split is calculated from MRP × quantity: retailer margin uses the product's configured margin, platform fee is 3%, and the balance is brand revenue. Demo server state is process-memory only; production persistence must use Supabase transactions/RPCs.

## Offline and PWA

The service worker caches the public shell and same-origin GET responses, and navigations fall back to `/offline`. The retailer sale component stores sales locally when `navigator.onLine` is false. Before production launch, add a durable IndexedDB queue and a signed idempotent sync endpoint; localStorage is a lightweight demo queue and may be cleared by the browser. Serve over HTTPS (Vercel does this automatically).

## Environment variables

| Variable | Purpose |
|---|---|
| `NEXT_PUBLIC_SUPABASE_URL` | Supabase project URL |
| `NEXT_PUBLIC_SUPABASE_ANON_KEY` | Browser-safe Supabase anon key |
| `SUPABASE_SERVICE_ROLE_KEY` | Server-only privileged key; never expose client-side |
| `NEXT_PUBLIC_APP_URL` | Canonical app URL |
| `DEMANDLY_WEBHOOK_SECRET` | Secret for downstream webhook verification |

## Deploy to Vercel

1. Push this folder to a Git repository.
2. Import the repository in Vercel.
3. Set the environment variables above in Project Settings.
4. Deploy with the default Next.js preset.
5. In Supabase Auth, add the deployed domain to allowed redirect URLs.
6. Test installability, offline behaviour and all role permissions on a real mobile device.

## Security and production hardening

- The SQL migration enables RLS and scopes retailer, brand and admin reads by role and ownership.
- The UI role picker is explicitly a demo convenience, not a security boundary. Production must derive role from the authenticated `profiles` row and enforce it in every API route and server component.
- Implement atomic sale posting in a Postgres function/transaction to prevent overselling and double-crediting. Use idempotency keys for offline sync.
- Validate webhook signatures, uploads, settlement requests and admin actions server-side. Replace demo settlement with a payment provider and reconciliation process.
- Add a barcode decoding library (for example, `@zxing/browser`) and secure camera permission flow for physical scanning.
- Configure real Telugu translations and user preference persistence before launch.

## Project structure

```text
app/                 Next.js routes, role workspaces and API handlers
components/           Shared UI, shell, charts, scan-sale and PWA components
lib/                  Demo data, Supabase client, utilities and mock sale ledger
public/                Service worker, product illustrations and PWA icons
supabase/migrations/   Schema and RLS
supabase/seed.sql      Hyderabad demo seed dataset
```

## Brand

- Deep Teal `#0F766E`
- Mango Orange `#F59E0B`
- Off White `#FAFAF9`
- Warm Sand `#F5E9DA`
- Charcoal `#1F2937`
- Poppins headings, Inter body copy
