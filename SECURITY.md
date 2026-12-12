# Demandly Security Notes

## Authentication and roles
- Supabase Auth is the only sign-in provider: SMS phone OTP and email magic-link sign-in.
- The auth-user trigger creates a minimal retailer-role profile and ignores user-supplied role metadata.
- Authenticated onboarding may create a retailer or brand business profile through a constrained database RPC; it cannot create or promote an admin. Both business types remain `pending` until an admin approves them.
- Admin identities must be provisioned out-of-band by a trusted database operator.
- Server routes load the Supabase SSR session and derive permissions from `profiles.role`. Browser role selection is not an authorization mechanism.

## Data access and integrity
- RLS is enabled on the business tables. API routes check authenticated role and depend on RLS for ownership scoping.
- The service-role secret is not included in browser code or required by these app routes.
- Sales, wallet transactions, inventory ledger and audit records are append-only. Sale posting locks the retailer stock row, checks ownership, active account, expiry and quantity, applies the configured platform fee, and uses a retailer-scoped idempotency key.
- Order creation and stock reallocation use database RPCs to validate inputs and apply atomic changes.
- Profile changes use a database RPC; role, account status, phone and email identity fields cannot be changed by ordinary profile updates.

## Webhooks and browser security
- The payment webhook route requires HMAC-SHA256 in `x-demandly-signature`; it deliberately does not persist payment status until a provider-specific event processor is implemented.
- The service worker does not cache API/auth responses or queue offline sales.
- Camera permissions are requested only after the user starts the scanner.
- Security headers and same-origin checks for mutating same-site API requests are configured. Deploy behind HTTPS.

## Required work before production
- Add distributed rate limiting for OTP, auth endpoints and business APIs.
- Add provider-specific webhook event mapping, replay protection, persistence and reconciliation.
- Add private upload policy, file type/size validation and malware/content scanning for dispute evidence and profile media.
- Complete a role-separated RLS integration test matrix using real Supabase accounts.
- Review legacy migration policies against the deployed schema; this hardening work does not replace an independent audit.
- Complete payment-provider, settlement, refund and bank-account tokenization controls.
- Conduct an independent penetration test and operational backup/restore exercise.

The application is not hack-proof and must not be considered production-certified until these controls and tests are complete.
