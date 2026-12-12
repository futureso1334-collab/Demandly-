/**
 * Canonical origin for Supabase email confirmation and password recovery.
 * Production deliberately has no request-host/window-origin fallback: a bad
 * Vercel environment must fail closed rather than send localhost/preview URLs.
 */
export function getAuthRedirectBaseUrl(): string {
  const configuredUrl = process.env.NEXT_PUBLIC_APP_URL?.trim();
  const candidate = configuredUrl || (process.env.NODE_ENV !== "production" ? "http://localhost:3000" : undefined);

  if (!candidate) {
    throw new Error("NEXT_PUBLIC_APP_URL must be configured for production authentication redirects.");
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
  if (process.env.NODE_ENV === "production" && ["localhost", "127.0.0.1", "::1"].includes(parsedUrl.hostname)) {
    throw new Error("Production authentication redirects must not point to localhost.");
  }
  if (parsedUrl.username || parsedUrl.password || parsedUrl.search || parsedUrl.hash) {
    throw new Error("NEXT_PUBLIC_APP_URL must contain only the application origin.");
  }
  return parsedUrl.origin;
}

export function getAuthRedirectUrl(path: string): string {
  if (!path.startsWith("/") || path.startsWith("//") || path.includes("\\")) {
    throw new Error("Authentication redirect path must be a safe application path.");
  }
  return new URL(path, getAuthRedirectBaseUrl()).toString();
}
