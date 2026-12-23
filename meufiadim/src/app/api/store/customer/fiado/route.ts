import { NextResponse } from "next/server";
import { getSupabaseAdmin } from "@/lib/encomendas";
import { cleanPhone } from "@/lib/customer-auth";
import { generatePixCopiaECola } from "@/lib/pix";
import {
  createMerchantCheckoutLink,
  getStoreInfinitePayConfig,
} from "@/lib/store-infinitepay";
import { getAppPublicBaseUrl } from "@/lib/order-service";
import {
  DEFAULT_FIADO_CREDIT_POLICY,
  evaluateCustomerCreditProfile,
} from "@/lib/store-features";

export const dynamic = "force-dynamic";

interface FiadoPaymentRequest {
  id: string;
  store_id: string;
  customer_id: string;
  amount: number;
  method: string;
  pix_code: string | null;
  status: "pending" | "confirmed" | "rejected";
  created_at: string;
  confirmed_at?: string | null;
}

/**
 * GET /api/store/customer/fiado?storeId=...&customerId=...&phone=...
 * Retorna saldo de fiado, vencimento, histórico de compras no fiado e pagamentos
 * (incluindo os que estão "Aguardando confirmação").
 * Checagem estrita server-side: cada cliente vê somente os próprios dados.
 */
export async function GET(req: Request) {
  try {
    const { searchParams } = new URL(req.url);
    const storeId = (searchParams.get("storeId") || "").trim();
    const customerId = (searchParams.get("customerId") || "").trim();
    const phone = cleanPhone(searchParams.get("phone") || "");

    if (!storeId || !customerId) {
      return NextResponse.json(
        { error: "storeId e customerId são obrigatórios." },
        { status: 400 }
      );
    }

    const supabase = getSupabaseAdmin();
    const { data: store } = await supabase
      .from("stores")
      .select("id, owner_id, name, pix_key, pix_city")
      .eq("id", storeId)
      .maybeSingle();

    if (!store) {
      return NextResponse.json({ error: "Loja não encontrada." }, { status: 404 });
    }

    // Validação server-side: cliente precisa pertencer à loja (e telefone bater se informado)
    const { data: customer } = await supabase
      .from("customers")
      .select("id, store_id, name, phone, balance, credit_limit, due_date")
      .eq("id", customerId)
      .eq("store_id", storeId)
      .maybeSingle();

    if (!customer) {
      return NextResponse.json(
        { error: "Cliente não encontrado nesta loja." },
        { status: 404 }
      );
    }
    if (phone && cleanPhone(customer.phone) !== phone) {
      return NextResponse.json({ error: "Acesso negado." }, { status: 403 });
    }

    const { data: fiadoSales } = await supabase
      .from("sales")
      .select("id, total_amount, payment_method, description, created_at")
      .eq("store_id", storeId)
      .eq("customer_id", customer.id)
      .ilike("payment_method", "%fiado%")
      .order("created_at", { ascending: false })
      .limit(30);

    let ownerMeta: Record<string, any> = {};
    if (store.owner_id) {
      const { data: ownerData } = await supabase.auth.admin.getUserById(store.owner_id);
      ownerMeta = ownerData?.user?.user_metadata || {};
    }

    // Lê solicitações de pagamento da tabela SQL (ou fallback em user_metadata)
    let payments: FiadoPaymentRequest[] = [];
    const { data: dbPayments, error: dbErr } = await supabase
      .from("fiado_payments")
      .select("id, store_id, customer_id, amount, method, pix_code, status, created_at, confirmed_at")
      .eq("store_id", storeId)
      .eq("customer_id", customer.id)
      .order("created_at", { ascending: false })
      .limit(20);

    if (!dbErr && Array.isArray(dbPayments)) {
      payments = dbPayments as FiadoPaymentRequest[];
    } else if (store.owner_id) {
      const metaList: FiadoPaymentRequest[] = Array.isArray(
        ownerMeta.fiado_payment_requests
      )
        ? ownerMeta.fiado_payment_requests
        : [];
      payments = metaList.filter(
        (p) => p.store_id === storeId && p.customer_id === customer.id
      );
    }

    const pendingTotal = payments
      .filter((p) => p.status === "pending")
      .reduce((acc, p) => acc + Number(p.amount || 0), 0);

    const creditPolicy = {
      ...DEFAULT_FIADO_CREDIT_POLICY,
      ...(ownerMeta.fiado_credit_policy || {}),
    };
    const creditProfile = evaluateCustomerCreditProfile({
      balance: Number(customer.balance || 0),
      creditLimit: Number(customer.credit_limit || 0),
      dueDate: customer.due_date || null,
      totalSalesCount: (fiadoSales || []).length,
    });

    return NextResponse.json({
      ok: true,
      storeName: store.name,
      hasPixKey: Boolean(store.pix_key),
      balance: Number(customer.balance || 0),
      creditLimit: Number(customer.credit_limit || 0),
      dueDate: customer.due_date || null,
      creditPolicy,
      creditProfile,
      pendingTotal: Number(pendingTotal.toFixed(2)),
      history: fiadoSales || [],
      payments,
    });
  } catch (err: any) {
    return NextResponse.json(
      { error: err?.message || "Erro ao consultar seu fiado." },
      { status: 500 }
    );
  }
}

/**
 * POST /api/store/customer/fiado
 * Gera Pix Copia e Cola para pagar tudo ou parte do fiado e registra como "pending"
 * (Aguardando confirmação do lojista — NÃO baixa o saldo automaticamente!).
 */
export async function POST(req: Request) {
  try {
    const body = await req.json();
    const storeId = String(body.storeId || "").trim();
    const customerId = String(body.customerId || "").trim();
    const phone = cleanPhone(String(body.phone || ""));
    const rawAmount = Number(body.amount);

    if (!storeId || !customerId || !Number.isFinite(rawAmount) || rawAmount <= 0) {
      return NextResponse.json(
        { error: "Informe um valor válido maior que zero." },
        { status: 400 }
      );
    }

    const supabase = getSupabaseAdmin();
    const { data: store } = await supabase
      .from("stores")
      .select("*")
      .eq("id", storeId)
      .maybeSingle();

    if (!store) {
      return NextResponse.json({ error: "Loja não encontrada." }, { status: 404 });
    }

    let ownerMeta: Record<string, any> = {};
    if (store.owner_id) {
      const { data: ownerData } = await supabase.auth.admin.getUserById(store.owner_id);
      ownerMeta = ownerData?.user?.user_metadata || {};
    }
    const storeIpCfg = getStoreInfinitePayConfig(store, ownerMeta);

    if (!store.pix_key && !storeIpCfg.enabled) {
      return NextResponse.json(
        { error: "Esta loja ainda não cadastrou chave Pix nem InfiniteTag. Combine o pagamento direto com o lojista." },
        { status: 400 }
      );
    }

    const { data: customer } = await supabase
      .from("customers")
      .select("id, store_id, name, phone, balance")
      .eq("id", customerId)
      .eq("store_id", storeId)
      .maybeSingle();

    if (!customer) {
      return NextResponse.json({ error: "Cliente não encontrado nesta loja." }, { status: 404 });
    }
    if (phone && cleanPhone(customer.phone) !== phone) {
      return NextResponse.json({ error: "Acesso negado." }, { status: 403 });
    }

    const currentBalance = Number(customer.balance || 0);
    if (currentBalance <= 0) {
      return NextResponse.json(
        { error: "Você não possui saldo em aberto nesta loja." },
        { status: 400 }
      );
    }

    const payAmount = Number(Math.min(rawAmount, currentBalance).toFixed(2));
    const paymentId = crypto.randomUUID();
    let checkoutUrl: string | null = null;
    let pixCode: string | null = null;

    if (storeIpCfg.enabled && storeIpCfg.handle && payAmount >= 1) {
      const orderNsu = `MFSTORE-FIADO-${paymentId.replace(/-/g, "").slice(0, 12).toUpperCase()}-${Date.now()}`;
      const amountCents = Math.round(payAmount * 100);
      const linkRes = await createMerchantCheckoutLink({
        handle: storeIpCfg.handle,
        orderNsu,
        description: `Pagamento de Fiado — ${store.name}`,
        amountCents,
        baseUrl: getAppPublicBaseUrl(req),
      });
      if (linkRes.ok) {
        checkoutUrl = linkRes.checkoutUrl;
        try {
          await supabase.from("store_payment_links").insert({
            store_id: storeId,
            kind: "fiado",
            fiado_payment_id: paymentId,
            customer_id: customer.id,
            handle_used: storeIpCfg.handle,
            order_nsu: orderNsu,
            invoice_slug: linkRes.invoiceSlug,
            checkout_url: linkRes.checkoutUrl,
            amount_cents: amountCents,
            status: "pending",
          });
        } catch {}
      }
    }

    if (!checkoutUrl && store.pix_key) {
      pixCode = generatePixCopiaECola({
        pixKey: store.pix_key,
        merchantName: store.name || "MEUFIADIM",
        merchantCity: store.pix_city || "BRASIL",
        amount: payAmount,
        txid: `FD${paymentId.replace(/-/g, "").slice(0, 12).toUpperCase()}`,
      });
    }

    const record: FiadoPaymentRequest = {
      id: paymentId,
      store_id: storeId,
      customer_id: customer.id,
      amount: payAmount,
      method: checkoutUrl ? "InfinitePay" : "Pix",
      pix_code: pixCode,
      status: "pending",
      created_at: new Date().toISOString(),
    };

    // 1. Tenta salvar na tabela fiado_payments (se migration v6 já aplicada)
    const { error: insertErr } = await supabase.from("fiado_payments").insert(record);

    // 2. Fallback zero-downtime em user_metadata do dono
    if (insertErr && store.owner_id) {
      const { data: ownerData } = await supabase.auth.admin.getUserById(store.owner_id);
      const ownerUser = ownerData?.user;
      if (ownerUser) {
        const meta = ownerUser.user_metadata || {};
        const prevList: FiadoPaymentRequest[] = Array.isArray(meta.fiado_payment_requests)
          ? meta.fiado_payment_requests
          : [];
        await supabase.auth.admin.updateUserById(ownerUser.id, {
          user_metadata: {
            ...meta,
            fiado_payment_requests: [record, ...prevList].slice(0, 100),
          },
        });
      }
    }

    return NextResponse.json({
      ok: true,
      payment: record,
      pixCode,
      checkoutUrl,
      message: checkoutUrl
        ? "Link InfinitePay gerado! Assim que confirmado na InfinitePay, o saldo será atualizado."
        : "Pix gerado! Assim que você pagar, o saldo será atualizado quando o lojista confirmar o recebimento.",
    });
  } catch (err: any) {
    return NextResponse.json(
      { error: err?.message || "Erro ao gerar Pix de pagamento." },
      { status: 500 }
    );
  }
}
