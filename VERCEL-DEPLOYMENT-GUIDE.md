# Vercel deployment guide

1. Back up the current GitHub repository and Supabase database before changing production.
2. Replace the repository source with the contents of the extracted release while preserving the repository's `.git` directory and any intentional deployment-specific configuration not present in this archive.
3. Commit and push the changes to `main` (commands below).
4. In Vercel → Project → Settings → Environment Variables, set:
   - `NEXT_PUBLIC_SUPABASE_URL` = existing Supabase project URL
   - `NEXT_PUBLIC_SUPABASE_ANON_KEY` = existing anon/publishable key
   - `NEXT_PUBLIC_APP_URL` = `https://demandly-five.vercel.app`
   - `DEMANDLY_WEBHOOK_SECRET` = existing webhook secret, if configured
5. Ensure `NEXT_PUBLIC_APP_URL` is set for Production. Set Preview only if preview email redirects are intentionally configured; otherwise avoid sending production user emails from previews.
6. Confirm the Supabase Site URL and Redirect URL allowlist match `SUPABASE-CONFIGURATION.md`.
7. Trigger a Vercel deployment from `main` and wait for the build to complete.
8. Test registration, email confirmation, login, logout, and password recovery using a new staging/test account before announcing the change.

## Git commands

Run these from your local clone after copying the extracted project files into the repository working tree:

```bash
git status
git add -A
git commit -m "Simplify authentication to email and password"
git push origin main
```

Do not commit `.env.local`, credentials, `.next`, or `node_modules`. If GitHub returns HTTP 403, verify that the authenticated Git account has write access to the repository; do not force-push as a workaround.
