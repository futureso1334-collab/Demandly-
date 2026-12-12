# Second-pass QA notes

This release is based on the uploaded `Demandly--main.zip` source. The authentication pass replaced the former Google/phone OTP/email magic-link interface with email/password registration and login, standard Supabase confirmation and recovery links, a canonical production redirect resolver, and verified-email checks for protected API and onboarding access.

The pre-existing source-level regression checks were retained and expanded. `node --test` passes all 18 tests in this environment. Dependency installation timed out, so TypeScript validation and the Next.js production build could not be executed here. Live Supabase email delivery, callback/session behavior, RLS and production redirects require the user's Supabase and Vercel configuration.

No production database, remote GitHub branch, Supabase project settings, or Vercel deployment was modified.
