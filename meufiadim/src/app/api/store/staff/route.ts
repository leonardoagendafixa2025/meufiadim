import { NextResponse } from "next/server";
import { getSupabaseAdmin } from "@/lib/encomendas";
import { resolveStoreActor } from "@/lib/staff-auth";

export const dynamic = "force-dynamic";

/**
 * GET /api/store/staff — Lista funcionários da loja (somente DONO).
 */
export async function GET(req: Request) {
  const auth = await resolveStoreActor(req);
  if (!auth.ok) {
    return NextResponse.json({ error: auth.error }, { status: auth.status });
  }
  if (auth.actor.role !== "owner") {
    return NextResponse.json(
      { error: "Acesso negado. Apenas o dono pode gerenciar a equipe." },
      { status: 403 }
    );
  }

  const supabase = getSupabaseAdmin();
  const { data: staff, error } = await supabase
    .from("store_staff")
    .select("id, user_id, name, email, role, active, created_at, updated_at")
    .eq("store_id", auth.actor.storeId)
    .order("created_at", { ascending: false });

  if (error) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }

  return NextResponse.json({ ok: true, staff: staff || [] });
}

/**
 * POST /api/store/staff — Cria novo funcionário ligado exclusivamente à loja do dono.
 */
export async function POST(req: Request) {
  const auth = await resolveStoreActor(req);
  if (!auth.ok) {
    return NextResponse.json({ error: auth.error }, { status: auth.status });
  }
  if (auth.actor.role !== "owner") {
    return NextResponse.json(
      { error: "Acesso negado. Apenas o dono pode criar funcionários." },
      { status: 403 }
    );
  }

  try {
    const body = await req.json();
    const name = String(body.name || "").trim();
    const email = String(body.email || "").trim().toLowerCase();
    const password = String(body.password || "");

    if (!name || !email || password.length < 6) {
      return NextResponse.json(
        { error: "Informe nome, e-mail válido e senha com pelo menos 6 caracteres." },
        { status: 400 }
      );
    }

    const supabase = getSupabaseAdmin();
    const { data: createdAuth, error: createErr } = await supabase.auth.admin.createUser({
      email,
      password,
      email_confirm: true,
      user_metadata: {
        role: "staff",
        store_id: auth.actor.storeId,
        staff_name: name,
      },
    });

    if (createErr || !createdAuth?.user) {
      return NextResponse.json(
        { error: createErr?.message || "Erro ao criar login do funcionário." },
        { status: 400 }
      );
    }

    const { data: inserted, error: insertErr } = await supabase
      .from("store_staff")
      .insert({
        store_id: auth.actor.storeId,
        user_id: createdAuth.user.id,
        name,
        email,
        role: "staff",
        active: true,
      })
      .select("id, user_id, name, email, role, active, created_at")
      .single();

    if (insertErr) {
      // Desfaz usuário criado no Auth para não deixar órfão
      await supabase.auth.admin.deleteUser(createdAuth.user.id).catch(() => {});
      return NextResponse.json({ error: insertErr.message }, { status: 500 });
    }

    return NextResponse.json({
      ok: true,
      member: inserted,
      message: `Funcionário "${name}" criado com sucesso!`,
    });
  } catch (err: any) {
    return NextResponse.json({ error: err?.message || "Erro interno." }, { status: 500 });
  }
}

/**
 * PATCH /api/store/staff — Edita nome, ativa/desativa (encerra acesso na hora!) ou redefine senha.
 */
export async function PATCH(req: Request) {
  const auth = await resolveStoreActor(req);
  if (!auth.ok) {
    return NextResponse.json({ error: auth.error }, { status: auth.status });
  }
  if (auth.actor.role !== "owner") {
    return NextResponse.json(
      { error: "Acesso negado. Apenas o dono pode editar funcionários." },
      { status: 403 }
    );
  }

  try {
    const body = await req.json();
    const staffId = String(body.staffId || "").trim();
    if (!staffId) {
      return NextResponse.json({ error: "staffId é obrigatório." }, { status: 400 });
    }

    const supabase = getSupabaseAdmin();
    const { data: existing } = await supabase
      .from("store_staff")
      .select("id, user_id, store_id, name, active")
      .eq("id", staffId)
      .eq("store_id", auth.actor.storeId)
      .maybeSingle();

    if (!existing) {
      return NextResponse.json({ error: "Funcionário não encontrado nesta loja." }, { status: 404 });
    }

    const dbUpdates: Record<string, any> = { updated_at: new Date().toISOString() };
    const authUpdates: Record<string, any> = {};

    if (typeof body.name === "string" && body.name.trim()) {
      dbUpdates.name = body.name.trim();
    }
    if (typeof body.active === "boolean") {
      dbUpdates.active = body.active;
      // Ao desativar, bloqueia o login imediatamente no Supabase Auth
      authUpdates.ban_duration = body.active ? "none" : "876000h";
    }
    if (typeof body.newPassword === "string" && body.newPassword.length > 0) {
      if (body.newPassword.length < 6) {
        return NextResponse.json(
          { error: "A nova senha precisa ter pelo menos 6 caracteres." },
          { status: 400 }
        );
      }
      authUpdates.password = body.newPassword;
    }

    const { error: updErr } = await supabase
      .from("store_staff")
      .update(dbUpdates)
      .eq("id", staffId)
      .eq("store_id", auth.actor.storeId);

    if (updErr) {
      return NextResponse.json({ error: updErr.message }, { status: 500 });
    }

    if (Object.keys(authUpdates).length > 0) {
      await supabase.auth.admin.updateUserById(existing.user_id, authUpdates);
    }

    return NextResponse.json({
      ok: true,
      message:
        body.active === false
          ? "Funcionário desativado e acesso encerrado imediatamente."
          : body.active === true
          ? "Funcionário reativado com sucesso."
          : body.newPassword
          ? "Senha redefinida com sucesso."
          : "Dados atualizados.",
    });
  } catch (err: any) {
    return NextResponse.json({ error: err?.message || "Erro interno." }, { status: 500 });
  }
}
