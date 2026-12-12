# Demandly

Demandly is a Next.js 15 / TypeScript application for a demand-driven distribution network. The updated source removes the shipped demo identity/data paths and uses Supabase-backed authentication and business records. This repository is an engineering baseline, **not a certification of production readiness**; limitations below must be closed and validated against a staging Supabase project before launch.

## Authentication and onboarding

- Phone sign-in uses Supabase Auth SMS OTP.
- Email sign-in uses Supabase Auth magic links.
- No fixed OTP, demo account, role selector at login, fake session token, or password-based demo login exists.
- A database trigger creates a minimal retailer-role profile for a newly authenticated identity. The authenticated onboarding RPC can create a retailer or brand business profile, with status `pending`.
- Retailer and brand workspaces are available only after an admin changes the business status to `active`.
- Admin identities must be provisioned out-of-band by a trusted database operator. Never promote an account from browser metadata or an ordinary user request.

### Supabase Auth setup

1. Create a Supabase project.
2. Enable Phone Auth and configure a production SMS provider for SMS OTP.
3. Configure email SMTP and allowed redirect URLs, including `${NEXT_PUBLIC_APP_URL}/api/auth/callback`.
4. Set `NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_ANON_KEY`, and `NEXT_PUBLIC_APP_URL`.
5. Apply migrations in order: `001_initial_schema.sql`, `002_production_auth_sales.sql`, `003_production_hardening.sql`, `004_profile_edit_rpc.sql`.
6. Test with distinct phone/email accounts and separate retailer, brand and admin identities in staging.

## Install and run

```bash
npm ci
cp .env.example .env.local
# Fill in the Supabase project URL, anon key and canonical app URL.
npm run dev
```

Validation commands:

```bash
npm test
npm run typecheck
npm run lint
npm run build
npm start
```

`lint` currently runs TypeScript checking because the original project has no ESLint configuration. It is not a substitute for a separately configured ESLint/security lint suite.

## Implemented database workflows

- Supabase SSR session handling and server-side role checks.
- Authenticated retailer/brand onboarding through a constrained RPC; admin is not self-assignable.
- Business profile updates with phone/email identity fields protected from direct profile mutation.
- Product catalogue reads and brand product creation, including optional unique barcode/GTIN.
- Retailer stock lookup and native Android Chromium `BarcodeDetector` camera scanning with manual stock/batch/barcode fallback.
- Sale posting through `record_sale`, which validates the active retailer, stock ownership, expiry and quantity, locks stock, handles idempotency, deducts stock and writes sales/transactions/inventory ledger/audit records in one PostgreSQL transaction. The admin must configure `platform_fee_percent` in Admin → Platform settings before the first sale; otherwise the RPC fails closed.
- Order creation through `create_demandly_order`, with server-side product/price validation, one-brand-per-order rule and idempotency.
- Settlement requests constrained by ledger balance. Requests are not payout confirmations.
- Persisted support tickets, dispute records and notification read state.
- Admin retailer/brand approval and stock reallocation through server-checked RPCs.
- Per-user language and notification preferences.
- PWA manifest, install prompt, service worker shell cache, offline status and fail-closed business operations while offline.
- Security headers, same-origin checks for mutating API requests, Supabase RLS and immutable ledger protections.

## Database migrations and production data

The migrations are additive and do not delete existing business rows. `supabase/seed.sql` is intentionally empty; it does not create sample users, products, stock, sales or wallet balances. Back up the database and apply migrations to staging first. Review the SQL against the actual deployed schema before production.

Admin bootstrap is an operator action. After creating an auth identity, a trusted database operator must assign `profiles.role='admin'` through a secure database session and create an audit record. Do not expose the service-role key in a browser or normal application runtime.

## Environment variables

| Variable | Purpose |
|---|---|
| `NEXT_PUBLIC_SUPABASE_URL` | Supabase project URL |
| `NEXT_PUBLIC_SUPABASE_ANON_KEY` | Browser-safe Supabase anon/publishable key; RLS is mandatory |
| `NEXT_PUBLIC_APP_URL` | Canonical HTTPS app URL used for email callback redirects |
| `DEMANDLY_WEBHOOK_SECRET` | HMAC secret used by the current webhook verification boundary |

No service-role key is required by the included app routes. If future trusted provisioning needs one, keep it in a separate server-only deployment environment and never prefix it with `NEXT_PUBLIC_`.

## Deploy

1. Back up the Supabase database.
2. Apply all four migrations to staging and run role-separated RLS tests.
3. Configure Supabase SMS, SMTP and redirect allowlists.
4. Set the environment variables in Vercel (or another HTTPS-capable Next.js host).
5. Deploy and verify the callback URL, camera permission flow, OTP delivery, RLS, sale concurrency/idempotency and offline fail-closed behavior on real Android devices.
6. Only enable financial operations after a payment provider, signed webhook persistence, settlement reconciliation and operational controls are implemented and tested.

## Known limitations — do not treat as production-ready yet

- Barcode decoding uses the browser `BarcodeDetector` API. Support differs by browser/device; the manual barcode/stock/batch entry path remains available. The requested maintained `@zxing/browser` fallback was not installed because package installation could not complete in this environment.
- Offline sale queuing/synchronization is intentionally disabled. The app does not claim offline sales succeeded or save unverified transactions locally.
- Payment-provider payouts, settlement execution, refunds, bank-account tokenization and provider reconciliation are not implemented. The app only records settlement requests and never marks a payout paid by itself.
- Webhook routes validate HMAC signatures but intentionally return a not-implemented response for payment persistence until provider-specific event mapping and reconciliation exist.
- Order records can be created and viewed by their buyer; full brand-side order fulfilment, cancellation/refund transitions and dispatch workflows are not complete.
- Support tickets are persisted, but there is no support-agent console, reply workflow or notification delivery integration.
- Dispute records and admin resolution are supported at a basic level; evidence uploads, object-storage policies and complete dispute lifecycle controls are not complete.
- Profile editing covers core account/business fields. Profile photo/logo uploads, verified phone/email change flows, bank/settlement profile data, full session inventory and account deletion orchestration are not complete.
- Notification preferences and read state persist; email/SMS/push notification delivery is not configured.
- Edge/API rate limiting and abuse monitoring need a durable shared service (for example, an edge rate limiter) before public launch. Supabase Auth's own limits do not rate-limit every business API.
- No live Supabase project was provided, so database migrations, real OTP delivery, RLS behavior, concurrency, payment flows and device camera behavior have not been integration-tested here.
- No independent penetration test or external security review has been performed. Legacy RLS policies in migration 001 require a final policy-by-policy review against the actual business model.

The application is not hack-proof. The second-pass QA found and fixed several source defects, but dependencies could not be installed in the execution environment, so semantic typechecking and the Next.js production build remain unverified. No staging database was available for migration execution or RLS testing. Treat this package as a development candidate, not a production release. See `TEST_REPORT.md` and `QA_SECOND_PASS.md`.
