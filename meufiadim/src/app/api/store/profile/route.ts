import { NextResponse } from "next/server";
import { getSupabaseAdmin } from "@/lib/encomendas";
import { cleanCep, fetchViaCep, formatCep } from "@/lib/viacep";
import { geocodeAddressServer, STORE_CATEGORIES } from "@/lib/geo";

export const dynamic = "force-dynamic";

/**
 * GET /api/store/profile
 * Retorna dados de endereço, categoria e visibilidade pública da loja do lojista autenticado.
 */
export async function GET(req: Request) {
  try {
    const authHeader = req.headers.get("authorization");
    if (!authHeader?.startsWith("Bearer ")) {
      return NextResponse.json({ error: "Não autenticado." }, { status: 401 });
    }
    const token = authHeader.replace("Bearer ", "").trim();
    const supabase = getSupabaseAdmin();
    const {
      data: { user },
      error: authErr,
    } = await supabase.auth.getUser(token);

    if (authErr || !user) {
      return NextResponse.json({ error: "Sessão inválida." }, { status: 401 });
    }

    const { data: store } = await supabase
      .from("stores")
      .select("*")
      .eq("owner_id", user.id)
      .maybeSingle();

    if (!store) {
      return NextResponse.json({ error: "Loja não encontrada." }, { status: 404 });
    }

    const profile = user.user_metadata?.store_directory_profile || {};

    return NextResponse.json({
      ok: true,
      profile: {
        category: store.category || profile.category || "Geral",
        cep: store.cep || profile.cep || "",
        street: store.street || profile.street || "",
        address_number: store.address_number || profile.address_number || "",
        neighborhood: store.neighborhood || profile.neighborhood || "",
        city: store.city || profile.city || "",
        state: store.state || profile.state || "",
        latitude:
          store.latitude !== null && store.latitude !== undefined
            ? Number(store.latitude)
            : profile.latitude ?? null,
        longitude:
          store.longitude !== null && store.longitude !== undefined
            ? Number(store.longitude)
            : profile.longitude ?? null,
        hide_street_address:
          store.hide_street_address !== undefined
            ? Boolean(store.hide_street_address)
            : Boolean(profile.hide_street_address),
        show_in_directory:
          store.show_in_directory !== undefined
            ? Boolean(store.show_in_directory)
            : Boolean(profile.show_in_directory),
      },
      categories: STORE_CATEGORIES,
    });
  } catch (err: any) {
    return NextResponse.json({ error: err?.message || "Erro interno." }, { status: 500 });
  }
}

/**
 * POST /api/store/profile
 * Salva endereço, categoria e opt-in de listagem pública da loja, geocodificando lat/lng no servidor.
 */
export async function POST(req: Request) {
  try {
    const authHeader = req.headers.get("authorization");
    if (!authHeader?.startsWith("Bearer ")) {
      return NextResponse.json({ error: "Não autenticado." }, { status: 401 });
    }
    const token = authHeader.replace("Bearer ", "").trim();
    const supabase = getSupabaseAdmin();
    const {
      data: { user },
      error: authErr,
    } = await supabase.auth.getUser(token);

    if (authErr || !user) {
      return NextResponse.json({ error: "Sessão inválida." }, { status: 401 });
    }

    const { data: store } = await supabase
      .from("stores")
      .select("id")
      .eq("owner_id", user.id)
      .maybeSingle();

    if (!store) {
      return NextResponse.json({ error: "Loja não encontrada." }, { status: 404 });
    }

    const body = await req.json();
    const category = String(body.category || "Geral").trim() || "Geral";
    const rawCep = cleanCep(String(body.cep || ""));
    let street = String(body.street || "").trim();
    const address_number = String(body.address_number || "").trim();
    let neighborhood = String(body.neighborhood || "").trim();
    let city = String(body.city || "").trim();
    let state = String(body.state || "").trim().toUpperCase().slice(0, 2);
    const hide_street_address = Boolean(body.hide_street_address);
    const show_in_directory = Boolean(body.show_in_directory);

    if (rawCep.length > 0 && rawCep.length !== 8) {
      return NextResponse.json(
        { error: "CEP inválido. Informe os 8 dígitos." },
        { status: 400 }
      );
    }

    if (rawCep.length === 8 && (!city || !neighborhood)) {
      const via = await fetchViaCep(rawCep);
      if (via) {
        street = street || via.logradouro || "";
        neighborhood = neighborhood || via.bairro || "";
        city = city || via.localidade || "";
        state = state || (via.uf || "").toUpperCase();
      }
    }

    const coords =
      rawCep.length === 8 || (neighborhood && city) || city
        ? await geocodeAddressServer({
            cep: rawCep,
            street: hide_street_address ? null : street,
            neighborhood,
            city,
            state,
          })
        : null;

    const savedProfile = {
      category,
      cep: rawCep ? formatCep(rawCep) : "",
      street,
      address_number,
      neighborhood,
      city,
      state,
      latitude: coords?.latitude ?? null,
      longitude: coords?.longitude ?? null,
      hide_street_address,
      show_in_directory,
      updated_at: new Date().toISOString(),
    };

    // 1. Persiste em user_metadata (garantia zero-downtime)
    await supabase.auth.admin.updateUserById(user.id, {
      user_metadata: {
        ...(user.user_metadata || {}),
        store_directory_profile: savedProfile,
      },
    });

    // 2. Tenta persistir nas colunas SQL da tabela stores (caso migration v5 já esteja aplicada)
    try {
      await supabase
        .from("stores")
        .update({
          category,
          cep: rawCep || null,
          street: street || null,
          address_number: address_number || null,
          neighborhood: neighborhood || null,
          city: city || null,
          state: state || null,
          latitude: coords?.latitude ?? null,
          longitude: coords?.longitude ?? null,
          hide_street_address,
          show_in_directory,
        } as any)
        .eq("id", store.id);
    } catch {
      // Ignora silenciosamente se migration v5 ainda não rodou no Supabase
    }

    return NextResponse.json({
      ok: true,
      profile: savedProfile,
      geocoded: Boolean(coords),
      message: coords
        ? "Endereço salvo e localização calculada com sucesso!"
        : "Endereço e visibilidade salvos com sucesso!",
    });
  } catch (err: any) {
    return NextResponse.json({ error: err?.message || "Erro interno." }, { status: 500 });
  }
}
