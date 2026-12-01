import type { Metadata } from "next";

/**
 * Metadata for a public page. Next merges metadata shallowly, so a page that sets
 * `openGraph` must repeat the site-wide fields. The OG image comes from app/opengraph-image.tsx.
 */
export function pageMetadata({ title, description, path }: { title: string; description: string; path: string }): Metadata {
  return {
    title,
    description,
    alternates: { canonical: path },
    openGraph: { type: "website", siteName: "FairGround", locale: "en_US", title: `${title} | FairGround`, description, url: path },
    twitter: { card: "summary_large_image", title: `${title} | FairGround`, description },
  };
}
