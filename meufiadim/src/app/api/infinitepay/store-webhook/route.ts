import { NextResponse } from "next/server";
import { getSupabaseAdmin } from "@/lib/encomendas";
import { verifyMerchantPaymentCheck } from "@/lib/store-infinitepay";
import { cleanPhone } from "@/lib/customer-auth";
import { formatBRL, getZapApiKey, getZapApiUrl } from "@/lib/whatsapp";
import { sendWebPushToStoreTarget } from "@/lib/web-push";

export const dynamic = "force-dynamic";

/**
 * Processa a confirmação oficial de um link de pagamento da loja (idempotente).
 * Sempre consulta POST https://api.checkout.infinitepay.io/payment_check com a tag da loja.
 */
async function confirmStorePaymentLink(params: {
  orderNsu: string;
  transactionNsu?: string | null;
  slug?: string | null;
  receiptUrl?: string | null;
  rawWebhook?: any;
}) {
  const supabase = getSupabaseAdmin();
  const { data: linkRow } = await supabase
    .from("store_payment_links")
    .select("*")
    .eq("order_nsu", params.orderNsu)
    .maybeSingle();

  if (!linkRow) {
    return { ok: false, status: 404, error: "Link de pagamento não encontrado." };
  }

  // Idempotência: impede baixa duplicada
  if (linkRow.status === "paid") {
    return { ok: true, alreadyPaid: true, status: 200 };
  }

  // Confirmação oficial obrigatória no servidor da InfinitePay
  const check = await verifyMerchantPaymentCheck({
    handle: linkRow.handle_used,
    orderNsu: linkRow.order_nsu,
    transactionNsu: params.transactionNsu || linkRow.transaction_nsu,
    slug: params.slug || linkRow.invoice_slug,
  });

  if (!check.ok || !check.paid) {
    return { ok: false, status: 202, error: "Pagamento ainda não confirmado na InfinitePay." };
  }

  const expectedCents = Number(linkRow.amount_cents);
  const paidCents = Number(check.paidAmountCents ?? 0);

  // Segurança financeira: nunca confirmar pagamento com valor divergente
  if (!paidCents || Math.abs(paidCents - expectedCents) > 0) {
    await supabase
      .from("store_payment_links")
      .update({
        status: "amount_mismatch",
        paid_amount_cents: paidCents || null,
        raw_webhook: params.rawWebhook || check.raw,
        updated_at: new Date().toISOString(),
      })
      .eq("id", linkRow.id)
      .eq("status", "pending");

    return { ok: false, status: 409, error: "Valor pago diverge do valor do pedido." };
  }

  // Atualização atômica: apenas se ainda estiver "pending"
  const { data: updatedLink, error: updErr } = await supabase
    .from("store_payment_links")
    .update({
      status: "paid",
      paid_amount_cents: paidCents,
      transaction_nsu: params.transactionNsu || null,
      receipt_url: params.receiptUrl || null,
      raw_webhook: params.rawWebhook || check.raw,
      paid_at: new Date().toISOString(),
      updated_at: new Date().toISOString(),
    })
    .eq("id", linkRow.id)
    .eq("status", "pending")
    .select("*")
    .maybeSingle();

  if (updErr || !updatedLink) {
    return { ok: true, alreadyPaid: true, status: 200 };
  }

  // Atualiza pedido ou saldo do fiado
  const { data: store } = await supabase
    .from("stores")
    .select("id, name, whatsapp")
    .eq("id", linkRow.store_id)
    .maybeSingle();

  let notifText = "";
  const paidBRL = formatBRL(paidCents / 100);

  if (linkRow.kind === "fiado" && linkRow.customer_id) {
    const { data: customer } = await supabase
      .from("customers")
      .select("id, name, balance")
      .eq("id", linkRow.customer_id)
      .eq("store_id", linkRow.store_id)
      .maybeSingle();

    if (customer) {
      const nextBalance = Math.max(
        0,
        Number((Number(customer.balance || 0) - paidCents / 100).toFixed(2))
      );
      await supabase
        .from("customers")
        .update({ balance: nextBalance })
        .eq("id", customer.id)
        .eq("store_id", linkRow.store_id);

      if (linkRow.fiado_payment_id) {
        await supabase
          .from("fiado_payments")
          .update({ status: "confirmed", confirmed_at: new Date().toISOString() })
          .eq("id", linkRow.fiado_payment_id)
          .eq("store_id", linkRow.store_id);
      }

      notifText = `✅ *Pagamento de Fiado Confirmado — ${store?.name || "Loja"}*\n\nCliente: *${customer.name}*\nValor pago (InfinitePay): *${paidBRL}*\nSaldo restante: *${formatBRL(nextBalance)}*`;
    }
  } else if (linkRow.kind === "order" && linkRow.order_id) {
    notifText = `✅ *Pedido Pago na InfinitePay — ${store?.name || "Loja"}*\n\nValor confirmado: *${paidBRL}*\nPedido: #${String(linkRow.order_id).slice(0, 8)}`;
  }

  if (notifText && store) {
    if (store.whatsapp) {
      try {
        await fetch(`${getZapApiUrl()}/send`, {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            "x-api-key": getZapApiKey(),
          },
          body: JSON.stringify({
            phone: cleanPhone(store.whatsapp),
            text: notifText,
          }),
          signal: AbortSignal.timeout(5000),
        });
      } catch {}
    }

    await sendWebPushToStoreTarget({
      storeId: store.id,
      role: "merchant",
      title: `Pagamento confirmado (${paidBRL})`,
      body: linkRow.kind === "fiado" ? "Fiado pago via InfinitePay." : "Pedido pago via InfinitePay.",
      url: "/admin?tab=pedidos",
      tag: `ip-store-paid-${linkRow.id}`,
    });
  }

  return { ok: true, paid: true, status: 200 };
}

export async function POST(req: Request) {
  try {
    const payload = await req.json();
    const orderNsu = String(payload?.order_nsu || "").trim();
    if (!orderNsu || !orderNsu.startsWith("MFSTORE-")) {
      return NextResponse.json({ error: "order_nsu inválido." }, { status: 400 });
    }

    const res = await confirmStorePaymentLink({
      orderNsu,
      transactionNsu: payload?.transaction_nsu || null,
      slug: payload?.invoice_slug || payload?.slug || null,
      receiptUrl: payload?.receipt_url || null,
      rawWebhook: payload,
    });

    return NextResponse.json(res, { status: res.status });
  } catch (err: any) {
    return NextResponse.json({ error: err?.message || "Erro no webhook." }, { status: 500 });
  }
}
