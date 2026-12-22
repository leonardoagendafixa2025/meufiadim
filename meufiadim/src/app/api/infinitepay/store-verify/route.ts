import { NextResponse } from "next/server";
import { getSupabaseAdmin } from "@/lib/encomendas";
import { verifyMerchantPaymentCheck } from "@/lib/store-infinitepay";

export const dynamic = "force-dynamic";

/**
 * GET /api/infinitepay/store-verify?order_nsu=...
 * Voltar para a página de sucesso NÃO é prova de pagamento.
 * Este endpoint sempre confirma o status oficial no servidor da InfinitePay.
 */
export async function GET(req: Request) {
  try {
    const { searchParams } = new URL(req.url);
    const orderNsu = (searchParams.get("order_nsu") || "").trim();
    if (!orderNsu) {
      return NextResponse.json({ error: "order_nsu é obrigatório." }, { status: 400 });
    }

    const supabase = getSupabaseAdmin();
    const { data: linkRow } = await supabase
      .from("store_payment_links")
      .select("id, store_id, kind, handle_used, order_nsu, invoice_slug, amount_cents, status, paid_at")
      .eq("order_nsu", orderNsu)
      .maybeSingle();

    if (!linkRow) {
      return NextResponse.json({ ok: false, error: "Pagamento não encontrado." }, { status: 404 });
    }

    if (linkRow.status === "paid") {
      return NextResponse.json({
        ok: true,
        status: "paid",
        paid: true,
        amountCents: linkRow.amount_cents,
        paidAt: linkRow.paid_at,
      });
    }

    const check = await verifyMerchantPaymentCheck({
      handle: linkRow.handle_used,
      orderNsu: linkRow.order_nsu,
      slug: linkRow.invoice_slug,
    });

    return NextResponse.json({
      ok: true,
      status: check.paid ? "paid" : linkRow.status,
      paid: Boolean(check.paid && check.paidAmountCents === linkRow.amount_cents),
      amountCents: linkRow.amount_cents,
    });
  } catch (err: any) {
    return NextResponse.json({ error: err?.message || "Erro interno." }, { status: 500 });
  }
}
