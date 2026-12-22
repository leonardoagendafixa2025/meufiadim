import { NextResponse } from "next/server";
import { createClient } from "@supabase/supabase-js";
import { canMerchantAccessSystem } from "@/lib/infinitepay";
import {
  computeNextTransitionIso,
  DEFAULT_STORE_HOURS_CONFIG,
  evaluateStoreOpenStatus,
  type StoreHoursConfig,
} from "@/lib/store-hours";

export const dynamic = "force-dynamic";

function getSupabaseAdmin() {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL || "";
  const key = process.env.SUPABASE_SERVICE_ROLE_KEY || "";
  return createClient(url, key);
}

// GET /api/store/status?slug=nome-da-loja (público)
// ou GET /api/store/status com Authorization: Bearer ... (lojista vê a agenda completa)
export async function GET(req: Request) {
  try {
    const { searchParams } = new URL(req.url);
    const slug = searchParams.get("slug");
    const supabaseAdmin = getSupabaseAdmin();

    if (!slug) {
      const authHeader = req.headers.get("authorization");
      if (!authHeader?.startsWith("Bearer ")) {
        return NextResponse.json({ error: "Slug ou autenticação é obrigatório." }, { status: 400 });
      }
      const token = authHeader.replace("Bearer ", "").trim();
      const {
        data: { user },
        error: authErr,
      } = await supabaseAdmin.auth.getUser(token);
      if (authErr || !user) {
        return NextResponse.json({ error: "Sessão inválida." }, { status: 401 });
      }

      const meta = user.user_metadata || {};
      const hoursConfig: StoreHoursConfig = meta.store_hours_config || DEFAULT_STORE_HOURS_CONFIG;
      const evaluated = evaluateStoreOpenStatus({
        config: hoursConfig,
        fallbackIsOpen: meta.is_open ?? true,
      });

      return NextResponse.json({
        ok: true,
        is_open: evaluated.isOpen,
        mode: evaluated.mode,
        reason: evaluated.reason,
        next_open_label: evaluated.nextOpenLabel,
        override_until: evaluated.overrideUntil,
        hours_config: hoursConfig,
      });
    }

    const { data: store, error: storeErr } = await supabaseAdmin
      .from("stores")
      .select("id, owner_id, status")
      .eq("slug", slug)
      .single();

    if (storeErr || !store) {
      return NextResponse.json({ error: "Loja não encontrada." }, { status: 404 });
    }

    if (store.status === "blocked") {
      return NextResponse.json({
        ok: true,
        is_open: false,
        blocked: true,
        mode: "manual",
        next_open_label: null,
      });
    }

    const { data: userData } = await supabaseAdmin.auth.admin.getUserById(store.owner_id);
    const meta = userData?.user?.user_metadata || {};
    const evaluated = evaluateStoreOpenStatus({
      config: meta.store_hours_config || null,
      fallbackIsOpen: meta.is_open ?? true,
    });

    return NextResponse.json({
      ok: true,
      is_open: evaluated.isOpen,
      blocked: false,
      mode: evaluated.mode,
      reason: evaluated.reason,
      next_open_label: evaluated.nextOpenLabel,
    });
  } catch (err: any) {
    return NextResponse.json({ error: err.message }, { status: 500 });
  }
}

// POST /api/store/status — Atualiza Aberta/Fechada, override temporário ou agenda semanal
export async function POST(req: Request) {
  try {
    const authHeader = req.headers.get("authorization");
    if (!authHeader) {
      return NextResponse.json({ error: "Não autorizado." }, { status: 401 });
    }

    const token = authHeader.replace("Bearer ", "");
    const supabaseAdmin = getSupabaseAdmin();
    const {
      data: { user },
      error: authError,
    } = await supabaseAdmin.auth.getUser(token);

    if (authError || !user) {
      return NextResponse.json({ error: "Usuário não autenticado." }, { status: 401 });
    }

    const { data: merchantStore } = await supabaseAdmin
      .from("stores")
      .select("id")
      .eq("owner_id", user.id)
      .maybeSingle();

    if (merchantStore) {
      const accessCheck = await canMerchantAccessSystem(merchantStore.id);
      if (!accessCheck.allowed) {
        return NextResponse.json(
          { error: accessCheck.reason || "Operação bloqueada por pendência financeira." },
          { status: 403 }
        );
      }
    }

    const body = await req.json();
    const currentMeta = user.user_metadata || {};
    let nextHoursConfig: StoreHoursConfig =
      currentMeta.store_hours_config || DEFAULT_STORE_HOURS_CONFIG;
    let nextIsOpenFlag = currentMeta.is_open ?? true;

    // 1. Salvar agenda semanal e folgas/feriados
    if (body.hours_config) {
      nextHoursConfig = {
        enabled: Boolean(body.hours_config.enabled),
        weekly: body.hours_config.weekly || DEFAULT_STORE_HOURS_CONFIG.weekly,
        holidays: Array.isArray(body.hours_config.holidays)
          ? body.hours_config.holidays.filter((h: any) => h?.date)
          : [],
        override: body.hours_config.override ?? nextHoursConfig.override ?? null,
      };
    }

    // 2. Ações rápidas: override temporário ou voltar ao automático
    if (body.action === "reset_auto") {
      nextHoursConfig = { ...nextHoursConfig, override: null };
    } else if (body.action === "override_open" || body.action === "override_closed") {
      const mode = body.action === "override_open" ? "open" : "closed";
      nextIsOpenFlag = mode === "open";
      nextHoursConfig = {
        ...nextHoursConfig,
        override: {
          mode,
          setAt: new Date().toISOString(),
          until: computeNextTransitionIso(nextHoursConfig),
        },
      };
    } else if (typeof body.is_open === "boolean") {
      // Compatibilidade com botão manual existente
      nextIsOpenFlag = body.is_open;
      if (nextHoursConfig.enabled) {
        nextHoursConfig = {
          ...nextHoursConfig,
          override: {
            mode: body.is_open ? "open" : "closed",
            setAt: new Date().toISOString(),
            until: computeNextTransitionIso(nextHoursConfig),
          },
        };
      }
    }

    const { error: updateError } = await supabaseAdmin.auth.admin.updateUserById(user.id, {
      user_metadata: {
        ...currentMeta,
        is_open: nextIsOpenFlag,
        store_hours_config: nextHoursConfig,
      },
    });

    if (updateError) {
      return NextResponse.json({ error: updateError.message }, { status: 500 });
    }

    const evaluated = evaluateStoreOpenStatus({
      config: nextHoursConfig,
      fallbackIsOpen: nextIsOpenFlag,
    });

    return NextResponse.json({
      ok: true,
      is_open: evaluated.isOpen,
      mode: evaluated.mode,
      reason: evaluated.reason,
      next_open_label: evaluated.nextOpenLabel,
      override_until: evaluated.overrideUntil,
      hours_config: nextHoursConfig,
      message: evaluated.isOpen
        ? "Sua loja agora está ABERTA!"
        : "Sua loja agora está FECHADA!",
    });
  } catch (err: any) {
    return NextResponse.json({ error: err.message }, { status: 500 });
  }
}
