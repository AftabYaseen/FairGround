import type { MetadataRoute } from "next";
import { createClient } from "@supabase/supabase-js";
import { CANONICAL_ORIGIN } from "@/lib/canonical";
import { isSupabaseConfigured, SUPABASE_PUBLISHABLE_KEY, SUPABASE_URL } from "@/lib/env";
import type { Database } from "@/types/database";

// Rebuilt at most once an hour, so new provider profiles appear without a deploy.
export const revalidate = 3600;

const PUBLIC_PAGES: { path: string; priority: number; changeFrequency: "weekly" | "monthly" | "daily" }[] = [
  { path: "/", priority: 1, changeFrequency: "weekly" },
  { path: "/beta", priority: 0.9, changeFrequency: "weekly" },
  { path: "/providers", priority: 0.8, changeFrequency: "daily" },
  { path: "/faq", priority: 0.6, changeFrequency: "monthly" },
  { path: "/fairness-policy", priority: 0.6, changeFrequency: "monthly" },
  { path: "/signup", priority: 0.5, changeFrequency: "monthly" },
  { path: "/contact", priority: 0.4, changeFrequency: "monthly" },
  { path: "/terms", priority: 0.3, changeFrequency: "monthly" },
  { path: "/privacy", priority: 0.3, changeFrequency: "monthly" },
];

async function providerProfiles(): Promise<MetadataRoute.Sitemap> {
  if (!isSupabaseConfigured()) return [];
  try {
    // Anonymous, cookie-free client: only listed providers' public columns are readable.
    const supabase = createClient<Database>(SUPABASE_URL, SUPABASE_PUBLISHABLE_KEY, { auth: { persistSession: false } });
    const { data, error } = await supabase
      .from("providers")
      .select("slug, created_at")
      .eq("is_listed", true)
      .not("onboarded_at", "is", null)
      .order("created_at", { ascending: false })
      .limit(5000);
    if (error) {
      console.error("[sitemap] provider query failed:", error.message);
      return [];
    }
    return (data ?? []).map((p) => ({
      url: `${CANONICAL_ORIGIN}/p/${p.slug}`,
      lastModified: p.created_at,
      changeFrequency: "weekly" as const,
      priority: 0.7,
    }));
  } catch (err) {
    console.error("[sitemap] provider query failed:", err);
    return [];
  }
}

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  // Always the production host, whatever host served the sitemap.
  const base = CANONICAL_ORIGIN;
  const pages = PUBLIC_PAGES.map((p) => ({ url: `${base}${p.path === "/" ? "" : p.path}`, changeFrequency: p.changeFrequency, priority: p.priority }));
  return [...pages, ...(await providerProfiles())];
}
