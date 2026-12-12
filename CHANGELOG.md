# Changelog

## Email/password-only authentication

- Replaced the combined Google, phone OTP, email OTP/magic-link and password UI with email/password login.
- Added a dedicated `/register` page with email validation, password confirmation, and minimum password-strength checks.
- Registration uses Supabase email/password signup and the standard email confirmation redirect.
- Added password recovery email initiation from the login page and retained the secure password update page.
- Centralized authentication redirect URL generation using `NEXT_PUBLIC_APP_URL`; production requires HTTPS and has no localhost/request-host fallback.
- Updated the auth callback to exchange the Supabase code and constrain post-auth navigation to safe relative paths.
- Removed obsolete SMS OTP send/verify and email magic-link API endpoints.
- Updated settings copy, security documentation, setup guides, and automated contract tests.
- Retained the existing Supabase project, schema/migrations, user records, business workflows, and Demandly visual identity.

## Not included

- No welcome-email automation.
- No database migration, user deletion, GitHub push, Supabase project mutation, or Vercel deployment.
