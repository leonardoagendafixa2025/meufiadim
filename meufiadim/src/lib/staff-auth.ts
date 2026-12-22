import { getSupabaseAdmin } from "@/lib/encomendas";

export type StoreActorRole = "owner" | "staff";

export interface StoreActor {
  userId: string;
  email: string;
  actorName: string;
  role: StoreActorRole;
  storeId: string;
  storeName: string;
  ownerId: string;
}

/**
 * Resolve o usuário autenticado como DONO da loja ou FUNCIONÁRIO ativo.
 * Se o funcionário estiver desativado, nega o acesso imediatamente.
 */
export async function resolveStoreActor(
  req: Request
): Promise<
  | { ok: true; actor: StoreActor }
  | { ok: false; status: number; error: string }
> {
  const authHeader = req.headers.get("authorization");
  if (!authHeader?.startsWith("Bearer ")) {
    return { ok: false, status: 401, error: "Não autenticado." };
  }

  const token = authHeader.replace("Bearer ", "").trim();
  const supabase = getSupabaseAdmin();
  const {
    data: { user },
    error: authErr,
  } = await supabase.auth.getUser(token);

  if (authErr || !user) {
    return { ok: false, status: 401, error: "Sessão inválida ou expirada." };
  }

  // 1. Verifica se é dono de loja
  const { data: ownedStore } = await supabase
    .from("stores")
    .select("id, name, owner_id")
    .eq("owner_id", user.id)
    .maybeSingle();

  if (ownedStore) {
    return {
      ok: true,
      actor: {
        userId: user.id,
        email: user.email || "",
        actorName: user.user_metadata?.name || ownedStore.name || "Dono",
        role: "owner",
        storeId: ownedStore.id,
        storeName: ownedStore.name,
        ownerId: ownedStore.owner_id,
      },
    };
  }

  // 2. Verifica se é funcionário cadastrado
  const { data: staffRow } = await supabase
    .from("store_staff")
    .select("id, store_id, name, email, active")
    .eq("user_id", user.id)
    .maybeSingle();

  if (!staffRow) {
    return { ok: false, status: 403, error: "Usuário não vinculado a nenhuma loja." };
  }

  if (!staffRow.active) {
    return {
      ok: false,
      status: 403,
      error: "Seu acesso foi desativado pelo lojista.",
    };
  }

  const { data: staffStore } = await supabase
    .from("stores")
    .select("id, name, owner_id")
    .eq("id", staffRow.store_id)
    .maybeSingle();

  if (!staffStore) {
    return { ok: false, status: 404, error: "Loja vinculada não encontrada." };
  }

  return {
    ok: true,
    actor: {
      userId: user.id,
      email: staffRow.email || user.email || "",
      actorName: staffRow.name || "Funcionário",
      role: "staff",
      storeId: staffStore.id,
      storeName: staffStore.name,
      ownerId: staffStore.owner_id,
    },
  };
}

/**
 * Registra quem realizou cada venda, lançamento ou mudança de status.
 */
export async function logStoreAudit(params: {
  actor: StoreActor;
  action: string;
  entityType?: string;
  entityId?: string;
  details?: Record<string, any>;
}) {
  try {
    const supabase = getSupabaseAdmin();
    await supabase.from("store_audit_log").insert({
      store_id: params.actor.storeId,
      actor_user_id: params.actor.userId,
      actor_name: params.actor.actorName,
      actor_role: params.actor.role,
      action: params.action,
      entity_type: params.entityType || null,
      entity_id: params.entityId || null,
      details: params.details || null,
    });
  } catch {
    // Nunca quebra a operação principal caso log falhe
  }
}
