# Demandly source change inventory

This inventory compares the uploaded source archive with this updated source package.

Modified files: 52
- `.env.example`
- `.gitignore`
- `README.md`
- `app/admin/brands/page.tsx`
- `app/admin/disputes/page.tsx`
- `app/admin/layout.tsx`
- `app/admin/page.tsx`
- `app/admin/retailers/page.tsx`
- `app/admin/settings/page.tsx`
- `app/admin/stock/page.tsx`
- `app/api/_lib.ts`
- `app/api/admin/overview/route.ts`
- `app/api/auth/otp/send/route.ts`
- `app/api/auth/otp/verify/route.ts`
- `app/api/demand/route.ts`
- `app/api/disputes/route.ts`
- `app/api/orders/route.ts`
- `app/api/products/route.ts`
- `app/api/reallocate/route.ts`
- `app/api/retailer/stock/route.ts`
- `app/api/sales/route.ts`
- `app/api/wallet/route.ts`
- `app/api/webhooks/payment/route.ts`
- `app/api/webhooks/sale/route.ts`
- `app/api/webhooks/stock/route.ts`
- `app/brand/demand/page.tsx`
- `app/brand/layout.tsx`
- `app/brand/page.tsx`
- `app/brand/products/page.tsx`
- `app/brand/reports/page.tsx`
- `app/brand/settlements/page.tsx`
- `app/brand/stock/page.tsx`
- `app/login/page.tsx`
- `app/offline/page.tsx`
- `app/page.tsx`
- `app/register/brand/page.tsx`
- `app/register/retailer/page.tsx`
- `app/retailer/layout.tsx`
- `app/retailer/orders/page.tsx`
- `app/retailer/page.tsx`
- `app/retailer/stock/page.tsx`
- `app/retailer/support/page.tsx`
- `app/retailer/wallet/page.tsx`
- `components/app-shell.tsx`
- `components/data-table.tsx`
- `components/login-helper.tsx`
- `components/retailer-sale.tsx`
- `lib/supabase.ts`
- `next.config.ts`
- `package.json`
- `public/sw.js`
- `supabase/seed.sql`

Added files: 32
- `CHANGES.md`
- `CHANGED_FILES.md`
- `SECURITY.md`
- `TEST_REPORT.md`
- `app/account-pending/page.tsx`
- `app/api/admin/brands/[id]/route.ts`
- `app/api/admin/brands/route.ts`
- `app/api/admin/disputes/[id]/route.ts`
- `app/api/admin/retailers/[id]/route.ts`
- `app/api/admin/retailers/route.ts`
- `app/api/admin/settings/route.ts`
- `app/api/admin/stock/route.ts`
- `app/api/auth/callback/route.ts`
- `app/api/auth/email/send/route.ts`
- `app/api/auth/logout/route.ts`
- `app/api/brand/stock/route.ts`
- `app/api/notifications/route.ts`
- `app/api/preferences/route.ts`
- `app/api/profile/route.ts`
- `app/api/register/route.ts`
- `app/api/settlements/route.ts`
- `app/api/support/route.ts`
- `app/onboarding/page.tsx`
- `app/profile/page.tsx`
- `app/settings/page.tsx`
- `app/support/page.tsx`
- `lib/server-auth.ts`
- `middleware.ts`
- `supabase/migrations/002_production_auth_sales.sql`
- `supabase/migrations/003_production_hardening.sql`
- `supabase/migrations/004_profile_edit_rpc.sql`
- `tests/production-contract.test.mjs`

Removed files: 3
- `components/charts.tsx`
- `lib/demo-data.ts`
- `lib/mock-store.ts`


## Second-pass continuation changes (2026-12-12)

- Fixed `app/api/auth/callback/route.ts`: invalid declaration syntax; safe same-origin redirect validation retained.
- Fixed `app/api/register/route.ts`: six-digit PIN validation regex.
- Fixed `components/retailer-sale.tsx`: scanner stock type now includes the status field used by availability filtering.
- Fixed `app/admin/page.tsx`: unavailable analytics no longer render as a false zero sales count.
- Expanded `tests/production-contract.test.mjs` with regression checks for these defects and migration non-destructiveness.
- Replaced the previous test report with the second-pass command results and blockers; added `QA_SECOND_PASS.md`.
