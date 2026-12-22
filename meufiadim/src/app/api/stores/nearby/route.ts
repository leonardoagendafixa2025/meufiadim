import { NextResponse } from "next/server";
import { getSupabaseAdmin } from "@/lib/encomendas";
import { calculateDeliveryFee, cleanCep, formatCep } from "@/lib/viacep";
import {
  formatDistanceKm,
  haversineDistanceKm,
  resolveCepWithCoords,
  type GeoCoords,
} from "@/lib/geo";
import { evaluateStoreOpenStatus } from "@/lib/store-hours";

export const dynamic = "force-dynamic";

export interface PublicNearbyStoreCard {
  id: string;
  slug: string;
  name: string;
  logo_url: string | null;
  primary_color: string;
  category: string;
  neighborhood: string | null;
  city: string | null;
  state: string | null;
  is_open: boolean;
  distance_km: number | null;
  distance_label: string | null;
  delivers: boolean | null; // null quando usuário não informou CEP
  delivery_fee: number | null;
  delivery_estimate: string | null;
  only_pickup: boolean;
  min_order: number | null;
  payment_methods: string[];
}

/**
 * GET /api/stores/nearby
 * Lista lojas ativas que optaram por aparecer no diretório público do meufiadim.
 * Privacidade estrita: nunca expõe CPF/CNPJ, telefone, e-mail, chave Pix, fiado ou clientes.
 */
export async function GET(req: Request) {
  try {
    const { searchParams } = new URL(req.url);
    const rawCep = searchParams.get("cep") || "";
    const rawLat = searchParams.get("lat");
    const rawLng = searchParams.get("lng");
    const categoryFilter = (searchParams.get("category") || "").trim().toLowerCase();
    const openNowOnly = searchParams.get("openNow") === "1" || searchParams.get("openNow") === "true";
    const deliversOnly =
      searchParams.get("deliversOnly") === "1" || searchParams.get("deliversOnly") === "true";
    const queryFilter = (searchParams.get("q") || "").trim().toLowerCase();
    const page = Math.max(1, parseInt(searchParams.get("page") || "1", 10) || 1);
    const limit = Math.max(1, Math.min(24, parseInt(searchParams.get("limit") || "12", 10) || 12));

    let userCoords: GeoCoords | null = null;
    let userNeighborhood = "";
    let userCity = "";
    let userCep = "";
    let userLocationLabel: string | null = null;

    if (rawCep.trim()) {
      const digits = cleanCep(rawCep);
      if (digits.length !== 8) {
        return NextResponse.json(
          { ok: false, error: "CEP inválido. Digite os 8 números no formato 00000-000." },
          { status: 400 }
        );
      }

      const resolved = await resolveCepWithCoords(digits);
      if (!resolved) {
        return NextResponse.json(
          { ok: false, error: "CEP não encontrado. Verifique os números e tente novamente." },
          { status: 400 }
        );
      }

      userCep = resolved.cep;
      userNeighborhood = resolved.neighborhood;
      userCity = resolved.city;
      userCoords = resolved.coords;
      userLocationLabel = [resolved.neighborhood, resolved.city, resolved.state]
        .filter(Boolean)
        .join(", ") || formatCep(resolved.cep);
    } else if (rawLat && rawLng) {
      const lat = Number(rawLat);
      const lng = Number(rawLng);
      if (Number.isFinite(lat) && Number.isFinite(lng) && Math.abs(lat) <= 90 && Math.abs(lng) <= 180) {
        userCoords = { latitude: lat, longitude: lng };
        userLocationLabel = "Sua localização atual";
      }
    }

    const supabase = getSupabaseAdmin();
    const { data: stores, error: storesErr } = await supabase
      .from("stores")
      .select("*")
      .eq("status", "active");

    if (storesErr) {
      return NextResponse.json(
        { ok: false, error: "Erro ao consultar lojas." },
        { status: 500 }
      );
    }

    const activeStores = stores || [];
    const ownerMetaById = new Map<string, Record<string, any>>();

    // Carrega metadados dos donos em paralelo (limitado aos donos únicos das lojas ativas)
    const uniqueOwnerIds = Array.from(
      new Set(activeStores.map((s: any) => s.owner_id).filter(Boolean))
    );
    await Promise.all(
      uniqueOwnerIds.map(async (ownerId: string) => {
        try {
          const { data } = await supabase.auth.admin.getUserById(ownerId);
          ownerMetaById.set(ownerId, data?.user?.user_metadata || {});
        } catch {
          ownerMetaById.set(ownerId, {});
        }
      })
    );

    const hasUserLocation = Boolean(userCep || userCoords);
    const categoriesSet = new Set<string>();
    const cards: Array<PublicNearbyStoreCard & { _rank: number }> = [];

    for (const store of activeStores) {
      const meta = ownerMetaById.get(store.owner_id) || {};
      const profile = meta.store_directory_profile || {};

      // Somente lojas que marcaram "Aparecer na lista de lojas do meufiadim"
      const showInDirectory =
        store.show_in_directory === true || profile.show_in_directory === true;
      if (!showInDirectory) continue;

      const category = String(store.category || profile.category || "Geral").trim() || "Geral";
      categoriesSet.add(category);

      const openEval = evaluateStoreOpenStatus({
        config: meta.store_hours_config || null,
        fallbackIsOpen:
          meta.is_open !== undefined ? Boolean(meta.is_open) : store.is_open !== false,
      });
      const isOpen = openEval.isOpen;
      const neighborhood = store.neighborhood || profile.neighborhood || null;
      const city = store.city || profile.city || null;
      const state = store.state || profile.state || null;

      const storeLat =
        store.latitude !== null && store.latitude !== undefined
          ? Number(store.latitude)
          : profile.latitude !== undefined && profile.latitude !== null
          ? Number(profile.latitude)
          : null;
      const storeLng =
        store.longitude !== null && store.longitude !== undefined
          ? Number(store.longitude)
          : profile.longitude !== undefined && profile.longitude !== null
          ? Number(profile.longitude)
          : null;

      let distanceKm: number | null = null;
      if (
        userCoords &&
        storeLat !== null &&
        storeLng !== null &&
        Number.isFinite(storeLat) &&
        Number.isFinite(storeLng)
      ) {
        distanceKm = haversineDistanceKm(
          userCoords.latitude,
          userCoords.longitude,
          storeLat,
          storeLng
        );
      }

      const neighborhoods = Array.isArray(meta.delivery_neighborhoods)
        ? meta.delivery_neighborhoods
        : [];
      const cepRanges = Array.isArray(meta.delivery_cep_ranges)
        ? meta.delivery_cep_ranges
        : [];
      const hasDeliveryRules =
        neighborhoods.some((n: any) => n?.active) ||
        cepRanges.some((r: any) => r?.active);

      let delivers: boolean | null = null;
      let deliveryFee: number | null = null;
      // Não inventar tempo estimado se o lojista não informou
      let deliveryEstimate: string | null =
        typeof meta.delivery_time === "string" && meta.delivery_time.trim()
          ? meta.delivery_time.trim()
          : null;
      let onlyPickup = !hasDeliveryRules;

      const paymentMethods: string[] = Array.isArray(meta.payment_methods)
        ? meta.payment_methods.filter((m: any) => typeof m === "string" && m.trim())
        : Array.isArray(profile.payment_methods)
        ? profile.payment_methods.filter((m: any) => typeof m === "string" && m.trim())
        : [];

      if (userCep) {
        if (hasDeliveryRules) {
          const calc = calculateDeliveryFee({
            neighborhoodName: userNeighborhood,
            cep: userCep,
            neighborhoods,
            cepRanges,
          });
          delivers = calc.found;
          deliveryFee = calc.found ? Number(calc.fee) : null;
          deliveryEstimate = calc.estimate || deliveryEstimate;
          onlyPickup = !calc.found;
        } else {
          delivers = false;
          onlyPickup = true;
        }
      }

      // Filtros
      if (categoryFilter && categoryFilter !== "todas" && category.toLowerCase() !== categoryFilter) {
        continue;
      }
      if (openNowOnly && !isOpen) continue;
      if (deliversOnly && userCep && !delivers) continue;
      if (queryFilter) {
        const hay = `${store.name || ""} ${category} ${neighborhood || ""} ${city || ""}`.toLowerCase();
        if (!hay.includes(queryFilter)) continue;
      }

      // Fallback de ordenação por mesmo bairro / mesma cidade quando não há coordenadas
      const sameNeighborhood =
        Boolean(userNeighborhood && neighborhood) &&
        userNeighborhood.toLowerCase().trim() === String(neighborhood).toLowerCase().trim();
      const sameCity =
        Boolean(userCity && city) &&
        userCity.toLowerCase().trim() === String(city).toLowerCase().trim();

      let rank = 3;
      if (sameNeighborhood) rank = 1;
      else if (sameCity) rank = 2;

      cards.push({
        id: store.id,
        slug: store.slug,
        name: store.name,
        logo_url: store.logo_url || null,
        primary_color: store.primary_color || "#059669",
        category,
        // Privacidade: apenas bairro, cidade e estado (nunca rua/número para quem atende em casa)
        neighborhood,
        city,
        state,
        is_open: isOpen,
        distance_km: distanceKm,
        distance_label: formatDistanceKm(distanceKm),
        delivers,
        delivery_fee: deliveryFee,
        delivery_estimate: deliveryEstimate,
        only_pickup: onlyPickup,
        min_order:
          meta.min_order !== undefined && meta.min_order !== null && Number(meta.min_order) > 0
            ? Number(meta.min_order)
            : null,
        payment_methods: paymentMethods,
        _rank: rank,
      });
    }

    // Ordenação
    cards.sort((a, b) => {
      if (hasUserLocation) {
        // 1º: abertas que entregam no CEP
        const aTop = a.is_open && a.delivers === true ? 0 : a.is_open ? 1 : 2;
        const bTop = b.is_open && b.delivers === true ? 0 : b.is_open ? 1 : 2;
        if (aTop !== bTop) return aTop - bTop;

        // 2º: distância real (Haversine) quando ambas têm coordenadas
        if (a.distance_km !== null && b.distance_km !== null) {
          return a.distance_km - b.distance_km;
        }
        if (a.distance_km !== null) return -1;
        if (b.distance_km !== null) return 1;

        // 3º: fallback mesmo bairro > mesma cidade
        if (a._rank !== b._rank) return a._rank - b._rank;
      } else {
        if (a.is_open !== b.is_open) return a.is_open ? -1 : 1;
      }
      return a.name.localeCompare(b.name, "pt-BR");
    });

    const total = cards.length;
    const start = (page - 1) * limit;
    const paginated = cards.slice(start, start + limit).map(({ _rank, ...rest }) => rest);

    return NextResponse.json({
      ok: true,
      stores: paginated,
      categories: Array.from(categoriesSet).sort((a, b) => a.localeCompare(b, "pt-BR")),
      pagination: {
        page,
        limit,
        total,
        hasMore: start + limit < total,
      },
      location: {
        hasLocation: hasUserLocation,
        cep: userCep ? formatCep(userCep) : null,
        neighborhood: userNeighborhood || null,
        city: userCity || null,
        label: userLocationLabel,
      },
    });
  } catch (err: any) {
    return NextResponse.json(
      { ok: false, error: err?.message || "Erro interno ao buscar lojas." },
      { status: 500 }
    );
  }
}
