import { INFINITEPAY_API_BASE } from "@/lib/infinitepay";
import { getAppPublicBaseUrl } from "@/lib/order-service";

/**
 * Normaliza uma InfiniteTag aceitando com ou sem `$` no início.
 * Retorna null se inválida.
 */
export function normalizeInfiniteTag(raw: string | null | undefined): string | null {
  const cleaned = String(raw || "").trim().replace(/^\$+/, "").trim();
  if (!cleaned) return null;
  if (!/^[a-zA-Z0-9._-]{2,64}$/.test(cleaned)) return null;
  return cleaned;
}

export interface StoreInfinitePayConfig {
  handle: string | null;
  enabled: boolean;
}

/**
 * Lê a configuração de InfiniteTag própria da loja (SQL com fallback em user_metadata).
 * NUNCA usa process.env.INFINITEPAY_HANDLE (que é exclusivo das comissões da plataforma).
 */
export function getStoreInfinitePayConfig(
  store: Record<string, any> | null | undefined,
  ownerMeta?: Record<string, any> | null
): StoreInfinitePayConfig {
  const metaCfg = ownerMeta?.store_infinitepay || {};
  const rawHandle = store?.infinitepay_handle ?? metaCfg.handle ?? null;
  const handle = normalizeInfiniteTag(rawHandle);
  const enabledRaw =
    store?.infinitepay_enabled !== undefined && store?.infinitepay_enabled !== null
      ? Boolean(store.infinitepay_enabled)
      : Boolean(metaCfg.enabled);

  return {
    handle,
    enabled: Boolean(enabledRaw && handle),
  };
}

/**
 * Cria um link de checkout oficial na InfinitePay usando EXCLUSIVAMENTE a tag da loja.
 * Endpoint oficial: POST https://api.checkout.infinitepay.io/links
 */
export async function createMerchantCheckoutLink(params: {
  handle: string;
  orderNsu: string;
  description: string;
  amountCents: number;
  baseUrl?: string;
}): Promise<
  | { ok: true; checkoutUrl: string; invoiceSlug: string | null; raw: any }
  | { ok: false; status: number; error: string }
> {
  const handle = normalizeInfiniteTag(params.handle);
  if (!handle) {
    return { ok: false, status: 400, error: "InfiniteTag da loja inválida." };
  }

  const amountCents = Math.round(Number(params.amountCents || 0));
  if (!Number.isFinite(amountCents) || amountCents < 100) {
    return {
      ok: false,
      status: 400,
      error: "Valor mínimo para link de pagamento InfinitePay é R$ 1,00.",
    };
  }

  const siteUrl = (params.baseUrl || getAppPublicBaseUrl()).replace(/\/$/, "");
  const headers: Record<string, string> = {
    "Content-Type": "application/json",
  };
  const apiKey = (process.env.INFINITEPAY_API_KEY || "").trim();
  if (apiKey) {
    headers["X-Api-Key"] = apiKey;
  }

  try {
    const ipRes = await fetch(`${INFINITEPAY_API_BASE}/links`, {
      method: "POST",
      headers,
      body: JSON.stringify({
        handle,
        order_nsu: params.orderNsu,
        redirect_url: `${siteUrl}/pagamento-concluido?scope=store&order_nsu=${encodeURIComponent(
          params.orderNsu
        )}`,
        webhook_url: `${siteUrl}/api/infinitepay/store-webhook`,
        items: [
          {
            quantity: 1,
            price: amountCents,
            description: String(params.description || "Pedido MEU FIADIM").slice(0, 120),
          },
        ],
      }),
      signal: AbortSignal.timeout(10000),
    });

    const ipData = await ipRes.json().catch(() => ({}));
    if (!ipRes.ok) {
      return {
        ok: false,
        status: ipRes.status,
        error:
          ipData?.message ||
          ipData?.error ||
          "Erro ao gerar link na InfinitePay. Confira se a InfiniteTag está correta.",
      };
    }

    const checkoutUrl = ipData.url || ipData.checkout_url || ipData.link;
    if (!checkoutUrl) {
      return {
        ok: false,
        status: 502,
        error: "A InfinitePay não retornou a URL do link de pagamento.",
      };
    }

    const urlSlug = String(checkoutUrl).split("/").filter(Boolean).pop() || null;
    const invoiceSlug = ipData.slug || ipData.invoice_slug || urlSlug || null;

    return { ok: true, checkoutUrl, invoiceSlug, raw: ipData };
  } catch (err: any) {
    return {
      ok: false,
      status: 502,
      error: err?.message || "Falha ao conectar com a InfinitePay.",
    };
  }
}

/**
 * Confirma oficialmente um pagamento na InfinitePay usando o endpoint oficial:
 * POST https://api.checkout.infinitepay.io/payment_check
 */
export async function verifyMerchantPaymentCheck(params: {
  handle: string;
  orderNsu: string;
  transactionNsu?: string | null;
  slug?: string | null;
}): Promise<{
  ok: boolean;
  paid: boolean;
  amountCents: number | null;
  paidAmountCents: number | null;
  raw: any;
}> {
  const handle = normalizeInfiniteTag(params.handle);
  if (!handle) {
    return { ok: false, paid: false, amountCents: null, paidAmountCents: null, raw: null };
  }

  const headers: Record<string, string> = { "Content-Type": "application/json" };
  const apiKey = (process.env.INFINITEPAY_API_KEY || "").trim();
  if (apiKey) headers["X-Api-Key"] = apiKey;

  try {
    const res = await fetch(`${INFINITEPAY_API_BASE}/payment_check`, {
      method: "POST",
      headers,
      body: JSON.stringify({
        handle,
        order_nsu: params.orderNsu,
        ...(params.transactionNsu ? { transaction_nsu: params.transactionNsu } : {}),
        ...(params.slug ? { slug: params.slug } : {}),
      }),
      signal: AbortSignal.timeout(10000),
    });

    const data = await res.json().catch(() => ({}));
    if (!res.ok) {
      return { ok: false, paid: false, amountCents: null, paidAmountCents: null, raw: data };
    }

    const paid = Boolean(data.paid === true || data.success === true);
    const amountCents =
      data.amount !== undefined && data.amount !== null ? Number(data.amount) : null;
    const paidAmountCents =
      data.paid_amount !== undefined && data.paid_amount !== null
        ? Number(data.paid_amount)
        : amountCents;

    return { ok: true, paid, amountCents, paidAmountCents, raw: data };
  } catch {
    return { ok: false, paid: false, amountCents: null, paidAmountCents: null, raw: null };
  }
}
