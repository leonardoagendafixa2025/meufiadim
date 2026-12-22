import { NextResponse } from "next/server";
import { getSupabaseAdmin } from "@/lib/encomendas";
import { resolveStoreActor } from "@/lib/staff-auth";
import {
  createMerchantCheckoutLink,
  getStoreInfinitePayConfig,
  normalizeInfiniteTag,
} from "@/lib/store-infinitepay";
import { getAppPublicBaseUrl } from "@/lib/order-service";

export const dynamic = "force-dynamic";

/**
 * POST /api/store/payments/test
 * Gera um link de teste de R$ 1,00 usando a InfiniteTag informada pelo dono
 * para ele confirmar que o nome do recebedor é o dele.
 */
export async function POST(req: Request) {
  const auth = await resolveStoreActor(req);
  if (!auth.ok) {
    return NextResponse.json({ error: auth.error }, { status: auth.status });
  }
  if (auth.actor.role !== "owner") {
    return NextResponse.json(
      { error: "Acesso negado. Apenas o dono pode testar a InfiniteTag." },
      { status: 403 }
    );
  }

  try {
    const body = await req.json().catch(() => ({}));
    const supabase = getSupabaseAdmin();
    const [{ data: store }, { data: ownerData }] = await Promise.all([
      supabase.from("stores").select("*").eq("id", auth.actor.storeId).maybeSingle(),
      supabase.auth.admin.getUserById(auth.actor.ownerId),
    ]);

    const savedCfg = getStoreInfinitePayConfig(store, ownerData?.user?.user_metadata);
    const targetHandle = normalizeInfiniteTag(body.handle || savedCfg.handle);

    if (!targetHandle) {
      return NextResponse.json(
        { error: "Informe uma InfiniteTag válida para testar." },
        { status: 400 }
      );
    }

    const orderNsu = `MFSTORE-TEST-${auth.actor.storeId.slice(0, 6).toUpperCase()}-${Date.now()}`;
    const result = await createMerchantCheckoutLink({
      handle: targetHandle,
      orderNsu,
      description: `Teste de recebimento — ${auth.actor.storeName}`,
      amountCents: 100, // R$ 1,00
      baseUrl: getAppPublicBaseUrl(req),
    });

    if (!result.ok) {
      return NextResponse.json({ error: result.error }, { status: result.status });
    }

    try {
      await supabase.from("store_payment_links").insert({
        store_id: auth.actor.storeId,
        kind: "test",
        handle_used: targetHandle,
        order_nsu: orderNsu,
        invoice_slug: result.invoiceSlug,
        checkout_url: result.checkoutUrl,
        amount_cents: 100,
        status: "pending",
      });
    } catch {}

    return NextResponse.json({
      ok: true,
      checkoutUrl: result.checkoutUrl,
      orderNsu,
      handle: targetHandle,
    });
  } catch (err: any) {
    return NextResponse.json({ error: err?.message || "Erro interno." }, { status: 500 });
  }
}
