# Demandly verification report — second pass

Date: 2026-12-12
Source: `Demandly-Updated-Source.zip` uploaded for this continuation.

## Source review

- Extracted the uploaded archive and verified ZIP integrity before inspection.
- Read `README.md`, `CHANGES.md`, `SECURITY.md`, `TEST_REPORT.md`, and the changed-file manifest.
- Enumerated the complete project tree and reviewed all 79 TypeScript/TSX files for syntax, with focused inspection of authentication, API routes, middleware, PWA, business UI, and all four Supabase migrations.
- Confirmed the archive contains the application source, migrations, tests, package manifest/lockfile, and configuration.
- No live project database or production database was accessed or modified.

## Corrections made in this pass

- Fixed invalid TypeScript syntax in `app/api/auth/callback/route.ts` that prevented a valid compile. The callback now redirects only to a same-origin path beginning with `/`, rejecting protocol-relative and backslash-containing values.
- Fixed the six-digit PIN Zod regex in `app/api/register/route.ts`; the prior expression matched a literal backslash sequence rather than six digits.
- Added the missing `status` property to the scanner's `StockRow` type, matching the availability check used by the component.
- Corrected the admin dashboard so a failed sales-count query displays unavailable (`—`) instead of presenting a false zero.
- Added regression contract tests for the above defects and for the absence of destructive table/data wipe statements in the migrations.

## Tests that passed

- `npm test`: **15 passed, 0 failed** (Node.js contract/static tests). These are source-level checks, not database integration tests.
- TypeScript parser pass using the globally available TypeScript 5.8.3 compiler API: **79 TS/TSX files parsed, 0 syntax diagnostics**. This is syntax validation only, not semantic typechecking.
- SQL migration static check: all four SQL files have balanced dollar-quoted blocks; no top-level `DROP TABLE`, `TRUNCATE TABLE`, or `DELETE FROM` statements were found. This is not PostgreSQL execution or SQL parser validation.
- ZIP integrity: verified after packaging.
- Source secret scan: no populated `.env.local` or known credential-shaped provider secrets included; `.env.example` contains variable names with empty values.

## Tests blocked or not run

- `npm ci --no-audit --no-fund`: timed out. A direct registry probe failed with `EAI_AGAIN` resolving `registry.npmjs.org`.
- `npm ci --offline --no-audit --no-fund`: failed because the required `zod` tarball is not present in the local npm cache. Dependencies are **not installed**.
- `npm run typecheck`: **failed in this environment** with 1,140 diagnostics because React, Next.js, Supabase and other package/type declarations are missing after the failed install; most are unresolved imports and cascading JSX/type errors. Therefore no successful semantic TypeScript check is claimed.
- `npm run lint`: exit code 1 for the same blocker; the current script is an alias for `tsc --noEmit`, not a separately configured ESLint run.
- `npm run build`: exit code 127; command failed with `next: not found` because Next.js dependencies are not installed.
- `npm audit`: no usable online audit was possible because the npm registry could not be resolved. The offline audit output is not treated as a security result.
- PostgreSQL migration execution, staging schema comparison, role-separated RLS tests, OTP delivery, API integration tests, concurrency/idempotency tests, and complete workflow tests were **not run**. No staging Supabase URL, database connection, project access token, or staging credentials were provided, and no Supabase CLI/PostgreSQL/Docker runtime is available in this environment.

## Production blockers and limitations still open

- A full dependency-backed TypeScript check and Next.js production build must pass in an environment with npm registry access.
- Apply migrations `001`–`004` to a disposable staging clone only after comparing the baseline schema. Validate execution, constraints, functions, grants, and RLS with actual retailer, brand, admin, and unauthenticated identities.
- Legacy RLS policies from migration `001` still require policy-by-policy validation against the actual staging schema and business model. Static presence of RLS is not proof of correct row isolation.
- Real phone OTP and email magic-link delivery require configured Supabase Auth providers, SMTP/SMS provider credentials, and redirect allowlists.
- Barcode scanning currently depends on native `BarcodeDetector`; browser/device support varies. A maintained `@zxing/browser` fallback is not included.
- Offline sales queue/synchronization is intentionally disabled; there is no offline sale workflow.
- Payment provider integration, payout execution/confirmation, refunds/returns, bank-account tokenization, provider-specific webhook mapping/replay protection/reconciliation are incomplete. Settlement requests are not payments.
- Order fulfilment, brand-side order management, cancellation/dispatch transitions, dispute evidence uploads, support-agent replies, notification delivery, full account deletion, verified contact-change workflows, profile/logo uploads, and KYC are incomplete.
- Distributed rate limiting and abuse monitoring are not implemented. An independent security review/penetration test and backup/restore exercise remain outstanding.

## Safety and data preservation

- This pass modified only the extracted working copy and created a new ZIP artifact. It did not overwrite the original uploaded ZIP, update the GitHub repository, run migrations against production, or delete production data.
- No destructive SQL table/data wipe statements were added. Staging migration execution remains unverified.

**Release status: NOT PRODUCTION-READY / NOT VERIFIED.** The source corrections and static tests are useful, but required build, staging, RLS, provider, and end-to-end workflow verification remain incomplete.
