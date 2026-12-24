import type { MetadataRoute } from "next";
import { createClient } from "@supabase/supabase-js";
import { getSiteUrl } from "@/lib/site-url";

export const revalidate = 3600;

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const siteUrl = getSiteUrl();
  const now = new Date();

  const staticRoutes: MetadataRoute.Sitemap = [
    {
      url: siteUrl,
      lastModified: now,
      changeFrequency: "daily",
      priority: 1,
    },
    {
      url: `${siteUrl}/login`,
      lastModified: now,
      changeFrequency: "monthly",
      priority: 0.8,
    },
  ];

  const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const supabaseAnonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;

  if (!supabaseUrl || !supabaseAnonKey) {
    return staticRoutes;
  }

  try {
    const client = createClient(supabaseUrl, supabaseAnonKey, {
      auth: { persistSession: false },
    });

    const { data: stores, error } = await client
      .from("stores")
      .select("slug, updated_at, created_at")
      .eq("status", "active")
      .limit(500);

    if (error || !stores?.length) {
      return staticRoutes;
    }

    const storeRoutes: MetadataRoute.Sitemap = stores
      .filter((s) => typeof s.slug === "string" && s.slug.trim().length > 0)
      .map((s) => {
        const lastModRaw = s.updated_at || s.created_at;
        const lastModified = lastModRaw ? new Date(lastModRaw) : now;
        return {
          url: `${siteUrl}/${encodeURIComponent(s.slug.trim())}`,
          lastModified: Number.isNaN(lastModified.getTime())
            ? now
            : lastModified,
          changeFrequency: "weekly" as const,
          priority: 0.9,
        };
      });

    return [...staticRoutes, ...storeRoutes];
  } catch {
    return staticRoutes;
  }
}
