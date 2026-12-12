# Changes in this release

This release simplifies Demandly authentication to email/password only. See `CHANGELOG.md` for the summary and `TEST_REPORT.md` for verification status.

- New dedicated email/password registration page at `/register`.
- Email/password login at `/login`.
- Standard Supabase email confirmation and password recovery redirects.
- Production redirects use the configured canonical `NEXT_PUBLIC_APP_URL`; no browser-origin or request-host fallback is used in production.
- Protected API authorization requires an authenticated user with a verified email.
- Removed Google OAuth, phone OTP, and email OTP/magic-link login UI and endpoints.
- Existing business onboarding, roles, data tables, RLS, and commerce application areas are retained.
