/**
 * Shared base-URL resolver for Supabase authentication redirects.
 *
 * Production must provide NEXT_PUBLIC_APP_URL. The supplied fallback is
 * accepted only outside production, so a misconfigured production deployment
 * cannot silently generate localhost or preview-domain authentication URLs.
 */
export function getAuthRedirectBaseUrl(fallbackOrigin?: string): string {
  const configuredUrl = process.env.NEXT_PUBLIC_APP_URL?.trim();
  const candidate =
    configuredUrl ||
    (process.env.NODE_ENV !== "production" ? fallbackOrigin : undefined);

  if (!candidate) {
    throw new Error(
      "NEXT_PUBLIC_APP_URL must be configured for production authentication redirects."
    );
  }

  let parsedUrl: URL;
  try {
    parsedUrl = new URL(candidate);
  } catch {
    throw new Error("NEXT_PUBLIC_APP_URL must be a valid absolute URL.");
  }

  if (parsedUrl.protocol !== "http:" && parsedUrl.protocol !== "https:") {
    throw new Error("Authentication redirect URL must use HTTP or HTTPS.");
  }

  if (process.env.NODE_ENV === "production" && parsedUrl.protocol !== "https:") {
    throw new Error("Production authentication redirects must use HTTPS.");
  }

  // Return only the origin, which also removes any trailing slash or path.
  return parsedUrl.origin;
}
