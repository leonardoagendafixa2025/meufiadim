import { NextResponse } from "next/server";
import { createClient } from "@supabase/supabase-js";
import { getSupabaseAdmin } from "@/lib/encomendas";
import { logStoreAudit, resolveStoreActor } from "@/lib/staff-auth";
import {
  getStoreInfinitePayConfig,
  normalizeInfiniteTag,
} from "@/lib/store-infinitepay";

export const dynamic = "force-dynamic";

/**
 * GET /api/store/payments — EXCLUSIVO DO DONO (funcionários recebem 403).
 */
export async function GET(req: Request) {
  const auth = await resolveStoreActor(req);
  if (!auth.ok) {
    return NextResponse.json({ error: auth.error }, { status: auth.status });
  }
  if (auth.actor.role !== "owner") {
    return NextResponse.json(
      { error: "Acesso negado. Apenas o dono pode acessar configurações de pagamento." },
      { status: 403 }
    );
  }

  const supabase = getSupabaseAdmin();
  const [{ data: store }, { data: ownerData }] = await Promise.all([
    supabase.from("stores").select("*").eq("id", auth.actor.storeId).maybeSingle(),
    supabase.auth.admin.getUserById(auth.actor.ownerId),
  ]);

  const cfg = getStoreInfinitePayConfig(store, ownerData?.user?.user_metadata);

  return NextResponse.json({
    ok: true,
    infinitepay_handle: cfg.handle || "",
    infinitepay_enabled: cfg.enabled,
  });
}

/**
 * POST /api/store/payments — EXCLUSIVO DO DONO.
 * Exige reconfirmação de senha e registra auditoria de cada alteração.
 */
export async function POST(req: Request) {
  const auth = await resolveStoreActor(req);
  if (!auth.ok) {
    return NextResponse.json({ error: auth.error }, { status: auth.status });
  }
  if (auth.actor.role !== "owner") {
    return NextResponse.json(
      { error: "Acesso negado. Apenas o dono pode alterar a InfiniteTag." },
      { status: 403 }
    );
  }

  try {
    const body = await req.json();
    const rawHandle = String(body.infinitepay_handle || "").trim();
    const enabled = Boolean(body.infinitepay_enabled);
    const currentPassword = String(body.currentPassword || "");

    if (!currentPassword) {
      return NextResponse.json(
        { error: "Confirme sua senha atual para alterar a InfiniteTag." },
        { status: 400 }
      );
    }

    // Reconfirmação de senha do dono no Supabase Auth
    const anonClient = createClient(
      process.env.NEXT_PUBLIC_SUPABASE_URL || "",
      process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY || ""
    );
    const { error: passErr } = await anonClient.auth.signInWithPassword({
      email: auth.actor.email,
      password: currentPassword,
    });
    if (passErr) {
      return NextResponse.json(
        { error: "Senha incorreta. Alteração não autorizada." },
        { status: 403 }
      );
    }

    const normalized = rawHandle ? normalizeInfiniteTag(rawHandle) : null;
    if (rawHandle && !normalized) {
      return NextResponse.json(
        { error: "InfiniteTag inválida. Use apenas letras, números, ponto, hífen ou underline." },
        { status: 400 }
      );
    }
    if (enabled && !normalized) {
      return NextResponse.json(
        { error: "Informe uma InfiniteTag válida antes de ativar." },
        { status: 400 }
      );
    }

    const supabase = getSupabaseAdmin();
    const { data: ownerData } = await supabase.auth.admin.getUserById(auth.actor.ownerId);
    const meta = ownerData?.user?.user_metadata || {};
    const prevCfg = getStoreInfinitePayConfig(null, meta);

    // 1. Espelho zero-downtime em user_metadata
    await supabase.auth.admin.updateUserById(auth.actor.ownerId, {
      user_metadata: {
        ...meta,
        store_infinitepay: {
          handle: normalized,
          enabled: Boolean(enabled && normalized),
          updated_at: new Date().toISOString(),
        },
      },
    });

    // 2. Persistência SQL em public.stores
    try {
      await supabase
        .from("stores")
        .update({
          infinitepay_handle: normalized,
          infinitepay_enabled: Boolean(enabled && normalized),
        } as any)
        .eq("id", auth.actor.storeId);
    } catch {
      // Ignora se migration v9 ainda não rodou
    }

    // 3. Registra na auditoria
    await logStoreAudit({
      actor: auth.actor,
      action: "UPDATE_INFINITEPAY_TAG",
      entityType: "store",
      entityId: auth.actor.storeId,
      details: {
        previousHandle: prevCfg.handle,
        newHandle: normalized,
        previousEnabled: prevCfg.enabled,
        newEnabled: Boolean(enabled && normalized),
      },
    });

    return NextResponse.json({
      ok: true,
      infinitepay_handle: normalized || "",
      infinitepay_enabled: Boolean(enabled && normalized),
      message: "InfiniteTag salva com sucesso!",
    });
  } catch (err: any) {
    return NextResponse.json({ error: err?.message || "Erro interno." }, { status: 500 });
  }
}
