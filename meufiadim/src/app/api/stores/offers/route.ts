import { NextResponse } from "next/server";
import { getSupabaseAdmin } from "@/lib/encomendas";
import { formatBRL } from "@/lib/whatsapp";

export const dynamic = "force-dynamic";

/**
 * GET /api/stores/offers
 * Retorna cupons ativos e dentro da validade de lojas ativas no diretório público.
 */
export async function GET() {
  try {
    const supabase = getSupabaseAdmin();
    const { data: stores, error } = await supabase
      .from("stores")
      .select("*")
      .eq("status", "active");

    if (error || !stores?.length) {
      return NextResponse.json({ ok: true, offers: [] });
    }

    const offers: Array<{
      id: string;
      code: string;
      discountLabel: string;
      minOrder: number;
      storeSlug: string;
      storeName: string;
      primaryColor: string;
    }> = [];

    const nowMs = Date.now();

    await Promise.all(
      stores.map(async (store: any) => {
        let meta: Record<string, any> = {};
        if (store.owner_id) {
          try {
            const { data } = await supabase.auth.admin.getUserById(store.owner_id);
            meta = data?.user?.user_metadata || {};
          } catch {}
        }
        const profile = meta.store_directory_profile || {};
        const showInDirectory =
          store.show_in_directory === true || profile.show_in_directory === true;
        if (!showInDirectory) return;

        let coupons: any[] = Array.isArray(meta.store_coupons) ? meta.store_coupons : [];
        const { data: dbCoupons, error: cErr } = await supabase
          .from("store_coupons")
          .select("*")
          .eq("store_id", store.id)
          .eq("active", true);

        if (!cErr && dbCoupons && dbCoupons.length > 0) {
          coupons = dbCoupons.map((c: any) => ({
            id: c.id,
            code: c.code,
            discountType: c.discount_type,
            discountValue: Number(c.discount_value),
            minOrder: Number(c.min_order || 0),
            active: Boolean(c.active),
            expiresAt: c.expires_at || null,
          }));
        }

        for (const c of coupons) {
          if (!c?.active || !c?.code) continue;
          if (c.expiresAt && new Date(c.expiresAt).getTime() < nowMs) continue;

          const discountLabel =
            c.discountType === "percent"
              ? `${Number(c.discountValue)}% OFF`
              : `${formatBRL(Number(c.discountValue))} OFF`;

          offers.push({
            id: `${store.id}-${c.code}`,
            code: String(c.code).toUpperCase(),
            discountLabel,
            minOrder: Number(c.minOrder || 0),
            storeSlug: store.slug,
            storeName: store.name,
            primaryColor: store.primary_color || "#059669",
          });
        }
      })
    );

    return NextResponse.json({
      ok: true,
      offers: offers.slice(0, 12),
    });
  } catch (err: any) {
    return NextResponse.json({ ok: false, offers: [], error: err?.message });
  }
}
