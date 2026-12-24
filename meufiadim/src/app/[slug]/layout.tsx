import type { Metadata } from "next";
import { createClient } from "@supabase/supabase-js";
import { getSiteUrl } from "@/lib/site-url";

interface StoreLayoutProps {
  children: React.ReactNode;
  params: Promise<{ slug: string }>;
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>;
}): Promise<Metadata> {
  const { slug } = await params;
  const cleanSlug = decodeURIComponent(slug || "").trim();
  const siteUrl = getSiteUrl();
  const storeUrl = `${siteUrl}/${encodeURIComponent(cleanSlug)}`;

  const fallbackTitle = cleanSlug
    ? `${cleanSlug} — Vitrine Online`
    : "Vitrine Online";
  const fallbackDescription =
    "Faça seu pedido online, acompanhe em tempo real e pague direto via Pix com atendimento no WhatsApp.";

  const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const supabaseAnonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;

  if (!supabaseUrl || !supabaseAnonKey || !cleanSlug) {
    return {
      title: fallbackTitle,
      description: fallbackDescription,
      alternates: { canonical: storeUrl },
      openGraph: {
        type: "website",
        locale: "pt_BR",
        url: storeUrl,
        siteName: "meufiadim",
        title: fallbackTitle,
        description: fallbackDescription,
      },
    };
  }

  try {
    const client = createClient(supabaseUrl, supabaseAnonKey, {
      auth: { persistSession: false },
    });

    const { data: store } = await client
      .from("stores")
      .select("name, slug, logo_url, status")
      .eq("slug", cleanSlug)
      .maybeSingle();

    if (!store) {
      return {
        title: fallbackTitle,
        description: fallbackDescription,
        alternates: { canonical: storeUrl },
      };
    }

    const title = `${store.name} — Peça Online`;
    const description = `Confira o catálogo de ${store.name}, faça seu pedido pelo celular com rastreamento ao vivo e pague via Pix ou fiado organizado.`;
    const logoUrl =
      typeof store.logo_url === "string" &&
      (store.logo_url.startsWith("https://") ||
        store.logo_url.startsWith("http://"))
        ? store.logo_url
        : null;

    return {
      title,
      description,
      alternates: { canonical: storeUrl },
      openGraph: {
        type: "website",
        locale: "pt_BR",
        url: storeUrl,
        siteName: "meufiadim",
        title,
        description,
        ...(logoUrl
          ? {
              images: [
                {
                  url: logoUrl,
                  width: 800,
                  height: 800,
                  alt: `Logo de ${store.name}`,
                },
              ],
            }
          : {}),
      },
      twitter: {
        card: logoUrl ? "summary" : "summary_large_image",
        title,
        description,
        ...(logoUrl ? { images: [logoUrl] } : {}),
      },
    };
  } catch {
    return {
      title: fallbackTitle,
      description: fallbackDescription,
      alternates: { canonical: storeUrl },
    };
  }
}

export default function StoreSlugLayout({ children }: StoreLayoutProps) {
  return children;
}
