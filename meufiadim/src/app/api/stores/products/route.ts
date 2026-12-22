import { NextResponse } from "next/server";
import { getSupabaseAdmin } from "@/lib/encomendas";

export const dynamic = "force-dynamic";

/**
 * GET /api/stores/products?q=pao
 * Busca produtos nas lojas ativas que marcaram opt-in no diretório público.
 * Privacidade estrita: retorna apenas dados públicos do produto e da loja.
 */
export async function GET(req: Request) {
  try {
    const { searchParams } = new URL(req.url);
    const q = (searchParams.get("q") || "").trim().toLowerCase();

    if (q.length < 2) {
      return NextResponse.json({
        ok: true,
        products: [],
        message: "Digite pelo menos 2 letras para buscar produtos.",
      });
    }

    const supabase = getSupabaseAdmin();
    const { data: stores, error: stErr } = await supabase
      .from("stores")
      .select("*")
      .eq("status", "active");

    if (stErr || !stores?.length) {
      return NextResponse.json({ ok: true, products: [] });
    }

    // Filtra apenas lojas que aceitaram aparecer no diretório público
    const publicStores = new Map<string, { id: string; slug: string; name: string; primary_color: string; is_open: boolean }>();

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

        const isOpen =
          meta.is_open !== undefined ? Boolean(meta.is_open) : store.is_open !== false;
        publicStores.set(store.id, {
          id: store.id,
          slug: store.slug,
          name: store.name,
          primary_color: store.primary_color || "#059669",
          is_open: isOpen,
        });
      })
    );

    const storeIds = Array.from(publicStores.keys());
    if (storeIds.length === 0) {
      return NextResponse.json({ ok: true, products: [] });
    }

    const { data: prods, error: prodErr } = await supabase
      .from("products")
      .select("id, store_id, name, category, price, stock, image_url")
      .in("store_id", storeIds)
      .ilike("name", `%${q}%`)
      .order("price", { ascending: true })
      .limit(40);

    if (prodErr) {
      return NextResponse.json({ ok: false, error: prodErr.message }, { status: 500 });
    }

    const results = (prods || []).map((p: any) => ({
      id: p.id,
      name: p.name,
      category: p.category || null,
      price: Number(p.price || 0),
      stock: p.stock !== null && p.stock !== undefined ? Number(p.stock) : null,
      available: p.stock === null || p.stock === undefined ? true : Number(p.stock) > 0,
      image_url: p.image_url || null,
      store: publicStores.get(p.store_id) || null,
    })).filter((item) => item.store !== null);

    return NextResponse.json({
      ok: true,
      products: results,
    });
  } catch (err: any) {
    return NextResponse.json(
      { ok: false, error: err?.message || "Erro ao buscar produtos." },
      { status: 500 }
    );
  }
}
