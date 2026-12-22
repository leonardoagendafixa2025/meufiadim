import { NextResponse } from "next/server";
import { authenticateSuperAdmin, getSupabaseAdmin } from "@/lib/infinitepay";
import { geocodeAddressServer } from "@/lib/geo";

export const dynamic = "force-dynamic";

/**
 * POST /api/superadmin/stores/backfill-geo
 * Rotina para preencher latitude/longitude das lojas já cadastradas que ainda não possuem coordenadas.
 * Respeita o limite de taxa do Nominatim (1 req/s).
 */
export async function POST(req: Request) {
  try {
    const auth = await authenticateSuperAdmin(req);
    if (!auth) {
      return NextResponse.json({ error: "Acesso restrito ao SuperAdmin." }, { status: 403 });
    }

    const supabase = getSupabaseAdmin();
    const { data: stores, error } = await supabase.from("stores").select("*");
    if (error) {
      return NextResponse.json({ error: error.message }, { status: 500 });
    }

    let updated = 0;
    let skipped = 0;
    let failed = 0;

    for (const store of stores || []) {
      let ownerMeta: Record<string, any> = {};
      if (store.owner_id) {
        try {
          const { data } = await supabase.auth.admin.getUserById(store.owner_id);
          ownerMeta = data?.user?.user_metadata || {};
        } catch {}
      }

      const profile = ownerMeta.store_directory_profile || {};
      const hasCoords =
        (store.latitude !== null && store.latitude !== undefined &&
          store.longitude !== null && store.longitude !== undefined) ||
        (profile.latitude !== null && profile.latitude !== undefined &&
          profile.longitude !== null && profile.longitude !== undefined);

      if (hasCoords) {
        skipped++;
        continue;
      }

      const cep = store.cep || profile.cep || "";
      const street = store.street || profile.street || "";
      const neighborhood = store.neighborhood || profile.neighborhood || "";
      const city = store.city || profile.city || "";
      const state = store.state || profile.state || "";

      if (!cep && !city) {
        skipped++;
        continue;
      }

      const coords = await geocodeAddressServer({ cep, street, neighborhood, city, state });
      if (!coords) {
        failed++;
        continue;
      }

      if (store.owner_id) {
        await supabase.auth.admin.updateUserById(store.owner_id, {
          user_metadata: {
            ...ownerMeta,
            store_directory_profile: {
              ...profile,
              latitude: coords.latitude,
              longitude: coords.longitude,
            },
          },
        });
      }

      try {
        await supabase
          .from("stores")
          .update({
            latitude: coords.latitude,
            longitude: coords.longitude,
          } as any)
          .eq("id", store.id);
      } catch {
        // Ignora se coluna SQL ainda não aplicada
      }

      updated++;
    }

    return NextResponse.json({
      ok: true,
      updated,
      skipped,
      failed,
    });
  } catch (err: any) {
    return NextResponse.json({ error: err?.message || "Erro interno." }, { status: 500 });
  }
}
