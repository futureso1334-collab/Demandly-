# Demandly installation guide

## 1. Prerequisites

- Node.js 20 or newer (use the version supported by your deployed Next.js 15 project).
- npm.
- Access to the existing Supabase project.
- Access to the existing Vercel project and GitHub repository.

## 2. Extract and install

1. Extract `Demandly-Email-Password-Only.zip`.
2. Open a terminal in the extracted `Demandly--main` project folder.
3. Run `npm ci`.
4. Copy `.env.example` to `.env.local`.
5. Fill in the existing Supabase URL and anon/publishable key. For local development set `NEXT_PUBLIC_APP_URL=http://localhost:3000`.
6. Run `npm run dev` and open `http://localhost:3000`.

## 3. Verify the authentication flow

1. Open `/register` and create a test account with an email address you control.
2. Confirm that the confirmation email arrives and click its link.
3. Confirm the browser returns to `/onboarding` on the configured host.
4. Sign out if a session is active, then open `/login` and sign in with the verified email/password.
5. On `/login`, choose **Forgot password?**, enter the account email, and open the recovery link.
6. Set and confirm a new password at `/reset-password`, then sign in with the new password.

Use a staging/test account first. Do not test by changing an existing user's password unless that is intended.

## 4. Run checks

```bash
npm test
npm run typecheck
npm run build
```

The real email and session checks require the private Supabase project configuration and SMTP delivery. See `TEST_REPORT.md`.
