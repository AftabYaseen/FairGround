import type { MetadataRoute } from "next";
import { headers } from "next/headers";
import { CANONICAL_ORIGIN, isCanonicalHost } from "@/lib/canonical";

/**
 * Decided per request by host, not by an environment variable:
 * - fairground.opalquality.com: normal indexing, private areas disallowed, sitemap listed.
 * - any other host (previews, *.vercel.app, localhost): disallow everything.
 */
export default async function robots(): Promise<MetadataRoute.Robots> {
  const host = (await headers()).get("host");
  if (!isCanonicalHost(host)) {
    return { rules: { userAgent: "*", disallow: "/" } };
  }
  return {
    rules: {
      userAgent: "*",
      allow: "/",
      // Signed-in areas, auth flows and APIs are private and should not be indexed.
      disallow: ["/dashboard", "/admin", "/account", "/my-request", "/request/", "/api/", "/auth/", "/verify-phone", "/reset-password", "/signup/check-email"],
    },
    sitemap: `${CANONICAL_ORIGIN}/sitemap.xml`,
    host: CANONICAL_ORIGIN,
  };
}
