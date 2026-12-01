/**
 * The public production host. Search engines may index this host only; every other host
 * (including *.vercel.app previews and the vercel.app production alias) gets
 * `X-Robots-Tag: noindex, nofollow` (next.config.ts) and a disallow-all robots.txt (app/robots.ts).
 *
 * Canonical URLs, Open Graph URLs and the sitemap always use this origin, whatever host served
 * the page. Links in emails and auth redirects still use NEXT_PUBLIC_SITE_URL (lib/env.ts).
 *
 * Kept free of imports so next.config.ts can use it.
 */
export const CANONICAL_HOST = "fairground.opalquality.com";
export const CANONICAL_ORIGIN = `https://${CANONICAL_HOST}`;

/** True only for the canonical host. Ignores the port and letter case. */
export function isCanonicalHost(host: string | null | undefined): boolean {
  if (!host) return false;
  return host.trim().toLowerCase().replace(/:\d+$/, "") === CANONICAL_HOST;
}
