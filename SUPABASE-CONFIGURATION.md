# Supabase configuration for email/password authentication

Use the existing Supabase project. Do not delete users, tables, migrations, or business records.

## Authentication provider

1. Open **Authentication → Providers → Email**.
2. Enable Email provider.
3. Enable/require email confirmation (the exact label may vary in the Supabase dashboard).
4. Keep password-based email sign-in enabled.
5. Phone provider may be disabled if no other trusted integration uses it. This Demandly UI no longer invokes it.
6. Do not enable magic-link login as a separate application login method.

## URL configuration

In **Authentication → URL Configuration**:

- Site URL: `https://demandly-five.vercel.app`
- Redirect URL: `https://demandly-five.vercel.app/api/auth/callback`
- Optional local redirect URL: `http://localhost:3000/api/auth/callback`

Do not add wildcard production redirect URLs. Supabase redirects must match the allowlist.

## Email templates and SMTP

- Configure SMTP with a verified sender/domain for reliable delivery.
- Keep the standard **Confirm signup** and **Reset password** templates.
- The app passes `/api/auth/callback` as `emailRedirectTo` / `redirectTo`; Supabase's standard confirmation/recovery action links must be preserved in the templates.
- Do not replace the confirmation email with a manually generated OTP or custom token.

## Application environment variables

Set these in the Vercel project and local `.env.local` as appropriate:

```dotenv
NEXT_PUBLIC_SUPABASE_URL=https://YOUR_PROJECT.supabase.co
NEXT_PUBLIC_SUPABASE_ANON_KEY=YOUR_ANON_OR_PUBLISHABLE_KEY
NEXT_PUBLIC_APP_URL=https://demandly-five.vercel.app
```

Local development only:

```dotenv
NEXT_PUBLIC_APP_URL=http://localhost:3000
```

Production code requires a valid HTTPS `NEXT_PUBLIC_APP_URL`; it does not fall back to the request host or browser origin. Never put the Supabase service-role key in a `NEXT_PUBLIC_` variable.

## Database

No database migration is introduced by this authentication simplification. Retain and apply the project's existing migrations only according to your current deployment process. The auth trigger/profile records and existing RLS policies remain part of the application architecture.
