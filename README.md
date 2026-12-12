# Demandly

Demandly is a Next.js 15 / TypeScript application for a demand-driven distribution network. This release changes the authentication experience to **email address + password only** while retaining the existing Supabase database, business workflows, and application areas.

## Authentication

- Registration uses Supabase `auth.signUp` with an email address and password.
- New users must click the standard Supabase email confirmation link before they can sign in.
- Login uses `auth.signInWithPassword` only.
- Password recovery uses Supabase `resetPasswordForEmail`; the callback exchanges the recovery code for a session, and the reset page updates the password with `auth.updateUser`.
- No Google OAuth, phone login, SMS OTP, email OTP, or magic-link login is provided.
- Email confirmation must remain enabled in Supabase. The registration UI fails closed if Supabase returns a session immediately, which indicates confirmation is disabled.
- Business onboarding and approval remain separate from authentication. Retailer and brand workspaces remain unavailable until their existing business profiles are approved; admin identities remain operator-provisioned.

## Install and run

```bash
npm ci
cp .env.example .env.local
# Set the Supabase project URL, anon key, and canonical app URL.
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

`lint` currently runs TypeScript checking because the repository has no ESLint configuration.

## Supabase configuration

1. Create or use the existing Supabase project. Do not delete or recreate its database or Auth users.
2. In **Authentication → Providers → Email**, enable Email provider and require email confirmation. Disable Phone provider if it is no longer needed by any external application.
3. In **Authentication → URL Configuration**, set the Site URL to `https://demandly-five.vercel.app`.
4. Add these Redirect URLs:
   - `https://demandly-five.vercel.app/api/auth/callback`
   - `http://localhost:3000/api/auth/callback` (local development only)
5. Configure a reliable SMTP sender for confirmation and recovery emails. Use Supabase's standard confirmation and password recovery templates; do not replace them with OTP templates.
6. Set Vercel environment variables:
   - `NEXT_PUBLIC_SUPABASE_URL`
   - `NEXT_PUBLIC_SUPABASE_ANON_KEY`
   - `NEXT_PUBLIC_APP_URL=https://demandly-five.vercel.app`
   - `DEMANDLY_WEBHOOK_SECRET` if the existing webhook integration is used
7. For local development, set `NEXT_PUBLIC_APP_URL=http://localhost:3000` in `.env.local`.
8. Keep the existing four database migrations and existing database rows. No auth migration or table deletion is required for this change.

## Existing application workflows retained

The release retains the existing retailer, brand, admin, product, stock, sales, orders, settlements, wallet, disputes, notifications, support, profile, preferences, PWA, and Supabase database code. Authentication is not a substitute for the separate business-role and approval checks.

## Known limitations and test boundaries

- Real registration, confirmation email delivery, recovery email delivery, Supabase session persistence, and RLS behavior require a configured Supabase project and valid credentials.
- The production build and static checks should be run using the included commands in the target Node environment. See `TEST_REPORT.md` for the checks actually completed for this package.
- This change does not implement future welcome-email automation.
- Existing product limitations around payments, settlement execution, offline sales, and business workflows remain as previously documented; this authentication-only change does not claim to complete them.
