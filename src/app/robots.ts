import type { MetadataRoute } from "next";
import { siteUrl } from "@/lib/env";

export default function robots(): MetadataRoute.Robots {
  const isProduction = process.env.VERCEL_ENV ? process.env.VERCEL_ENV === "production" : true;
  return {
    rules: isProduction
      ? {
          userAgent: "*",
          allow: "/",
          // Signed-in areas, auth flows and APIs are private and should not be indexed.
          disallow: ["/dashboard", "/admin", "/account", "/my-request", "/request/", "/api/", "/auth/", "/verify-phone", "/reset-password", "/signup/check-email"],
        }
      : // Vercel preview deployments: keep them out of search results.
        { userAgent: "*", disallow: "/" },
    sitemap: `${siteUrl()}/sitemap.xml`,
    host: siteUrl(),
  };
}
