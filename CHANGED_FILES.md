# Release file change summary

The package contains the complete project source tree, not a patch-only archive.

Authentication and supporting files changed for this release:

- `components/login-helper.tsx`
- `app/login/page.tsx`
- `app/register/page.tsx` (new)
- `app/reset-password/page.tsx`
- `app/api/auth/callback/route.ts`
- `lib/auth-redirect.ts`
- `lib/server-auth.ts`
- `app/onboarding/page.tsx`
- `app/account-pending/page.tsx`
- `app/settings/page.tsx`
- `tests/production-contract.test.mjs`
- `README.md`
- `SECURITY.md`
- `TEST_REPORT.md`
- `.env.example`
- `CHANGES.md`
- `CHANGED_FILES.md`

Removed obsolete endpoints:

- `app/api/auth/otp/send/route.ts`
- `app/api/auth/otp/verify/route.ts`
- `app/api/auth/email/send/route.ts`

Added deployment documentation:

- `INSTALLATION-GUIDE.md`
- `SUPABASE-CONFIGURATION.md`
- `VERCEL-DEPLOYMENT-GUIDE.md`
- `CHANGELOG.md`

No database migration, table, existing user, or commerce record is removed by this source update.
