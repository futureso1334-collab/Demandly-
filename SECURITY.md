# Security notes

## Authentication controls

- Supabase Auth is the only identity provider used by the application UI.
- Login is email/password only (`signInWithPassword`).
- Registration uses Supabase email/password signup and requires the standard email confirmation flow to be enabled.
- Password recovery uses Supabase's standard recovery email and a one-time recovery session established through the PKCE callback. No OTP code-entry login is implemented.
- Google OAuth, phone/SMS OTP, email OTP, and magic-link sign-in routes and UI are removed.
- Production confirmation/recovery redirects are built only from `NEXT_PUBLIC_APP_URL`. If it is missing or invalid in production, redirect generation fails closed. Browser `window.location.origin` and incoming request hosts are not used as production redirect fallbacks.
- The callback accepts only a same-site relative `next` path and exchanges the Supabase authorization code for the SSR session.
- Supabase email confirmation must remain enabled in the project settings. The client treats an immediate signup session as a configuration error and signs it out rather than proceeding.

## Authorization and data

- Server authorization derives the user and role from the authenticated Supabase session and `profiles` row.
- Business account approval remains separate from identity verification.
- Existing database migrations, RLS policies, tables, and user records are retained. No destructive schema migration is included.
- Supabase anon/publishable keys may be exposed as `NEXT_PUBLIC_` values; service-role secrets must never be placed in browser code.
- Mutating same-site API requests retain the existing origin checks, and the service worker does not cache API/auth requests.

## Operational requirements

- Configure Supabase Site URL and exact Redirect URLs for production and local development.
- Configure SMTP for confirmation and password recovery email delivery.
- Review Supabase Auth rate limits, SMTP deliverability, RLS policies, and logs before production launch.
- This source change is not a penetration test or a guarantee of production security.
