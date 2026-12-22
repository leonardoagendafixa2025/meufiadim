import { NextResponse } from "next/server";
import { getSupabaseAdmin } from "@/lib/encomendas";
import { normalizeOrderStatus } from "@/lib/store-features";

export const dynamic = "force-dynamic";

interface ReviewRecord {
  id: string;
  store_id: string;
  order_id: string;
  customer_id: string;
  customer_name: string;
  rating: number;
  comment: string | null;
  merchant_reply: string | null;
  merchant_replied_at: string | null;
  reported: boolean;
  report_reason: string | null;
  created_at: string;
}

/**
 * GET /api/store/reviews?storeId=...
 * Lista avaliações públicas da loja (sem dados pessoais — apenas primeiro nome).
 */
export async function GET(req: Request) {
  try {
    const { searchParams } = new URL(req.url);
    const storeId = (searchParams.get("storeId") || "").trim();
    if (!storeId) {
      return NextResponse.json({ error: "storeId é obrigatório." }, { status: 400 });
    }

    const supabase = getSupabaseAdmin();
    const { data: store } = await supabase
      .from("stores")
      .select("id, owner_id")
      .eq("id", storeId)
      .maybeSingle();

    if (!store) {
      return NextResponse.json({ error: "Loja não encontrada." }, { status: 404 });
    }

    let reviews: ReviewRecord[] = [];
    const { data: dbRows, error: dbErr } = await supabase
      .from("store_reviews")
      .select("id, store_id, order_id, customer_id, rating, comment, merchant_reply, merchant_replied_at, reported, report_reason, created_at, customer:customers(name)")
      .eq("store_id", storeId)
      .order("created_at", { ascending: false })
      .limit(50);

    if (!dbErr && Array.isArray(dbRows)) {
      reviews = dbRows.map((r: any) => {
        const cust = Array.isArray(r.customer) ? r.customer[0] : r.customer;
        const firstName = String(cust?.name || "Cliente").trim().split(" ")[0];
        return {
          id: r.id,
          store_id: r.store_id,
          order_id: r.order_id,
          customer_id: r.customer_id,
          customer_name: firstName,
          rating: Number(r.rating),
          comment: r.comment || null,
          merchant_reply: r.merchant_reply || null,
          merchant_replied_at: r.merchant_replied_at || null,
          reported: Boolean(r.reported),
          report_reason: r.report_reason || null,
          created_at: r.created_at,
        };
      });
    } else if (store.owner_id) {
      const { data: ownerData } = await supabase.auth.admin.getUserById(store.owner_id);
      const metaList: ReviewRecord[] = Array.isArray(ownerData?.user?.user_metadata?.store_reviews)
        ? ownerData!.user!.user_metadata.store_reviews
        : [];
      reviews = metaList.filter((r) => r.store_id === storeId);
    }

    const total = reviews.length;
    const avg =
      total > 0
        ? Number((reviews.reduce((acc, r) => acc + r.rating, 0) / total).toFixed(1))
        : null;

    return NextResponse.json({
      ok: true,
      averageRating: avg,
      totalReviews: total,
      reviews: reviews.map(({ customer_id, ...pub }) => pub),
    });
  } catch (err: any) {
    return NextResponse.json({ error: err?.message || "Erro interno." }, { status: 500 });
  }
}

/**
 * POST /api/store/reviews
 * Cria uma avaliação de 1 a 5 (somente para pedido ENTREGUE, uma por pedido).
 */
export async function POST(req: Request) {
  try {
    const body = await req.json();
    const storeId = String(body.storeId || "").trim();
    const orderId = String(body.orderId || "").trim();
    const customerId = String(body.customerId || "").trim();
    const rating = Math.round(Number(body.rating));
    const comment = String(body.comment || "").trim().slice(0, 500) || null;

    if (!storeId || !orderId || !customerId || !Number.isFinite(rating) || rating < 1 || rating > 5) {
      return NextResponse.json(
        { error: "Informe storeId, orderId, customerId e nota de 1 a 5." },
        { status: 400 }
      );
    }

    const supabase = getSupabaseAdmin();
    const { data: store } = await supabase
      .from("stores")
      .select("id, owner_id")
      .eq("id", storeId)
      .maybeSingle();

    if (!store) {
      return NextResponse.json({ error: "Loja não encontrada." }, { status: 404 });
    }

    // Valida que o pedido pertence àquele cliente/loja e está ENTREGUE
    const { data: sale } = await supabase
      .from("sales")
      .select("id, store_id, customer_id, order_status, customer:customers(name)")
      .eq("id", orderId)
      .eq("store_id", storeId)
      .eq("customer_id", customerId)
      .maybeSingle();

    if (!sale) {
      return NextResponse.json(
        { error: "Pedido não encontrado para este cliente nesta loja." },
        { status: 404 }
      );
    }

    let ownerMeta: Record<string, any> = {};
    if (store.owner_id) {
      const { data: ownerData } = await supabase.auth.admin.getUserById(store.owner_id);
      ownerMeta = ownerData?.user?.user_metadata || {};
    }

    const status = normalizeOrderStatus(
      sale.order_status || ownerMeta.order_statuses?.[orderId] || "RECEBIDO"
    );
    if (status !== "ENTREGUE") {
      return NextResponse.json(
        { error: "Você só pode avaliar pedidos que já foram entregues." },
        { status: 400 }
      );
    }

    const cust = Array.isArray(sale.customer) ? sale.customer[0] : sale.customer;
    const firstName = String(cust?.name || "Cliente").trim().split(" ")[0];
    const record: ReviewRecord = {
      id: crypto.randomUUID(),
      store_id: storeId,
      order_id: orderId,
      customer_id: customerId,
      customer_name: firstName,
      rating,
      comment,
      merchant_reply: null,
      merchant_replied_at: null,
      reported: false,
      report_reason: null,
      created_at: new Date().toISOString(),
    };

    const { error: insertErr } = await supabase.from("store_reviews").insert({
      id: record.id,
      store_id: record.store_id,
      order_id: record.order_id,
      customer_id: record.customer_id,
      rating: record.rating,
      comment: record.comment,
    });

    if (insertErr) {
      if (insertErr.code === "23505") {
        return NextResponse.json(
          { error: "Este pedido já foi avaliado anteriormente." },
          { status: 409 }
        );
      }
      // Fallback em user_metadata se migration v7 ainda não aplicada
      if (store.owner_id) {
        const prevList: ReviewRecord[] = Array.isArray(ownerMeta.store_reviews)
          ? ownerMeta.store_reviews
          : [];
        if (prevList.some((r) => r.order_id === orderId)) {
          return NextResponse.json(
            { error: "Este pedido já foi avaliado anteriormente." },
            { status: 409 }
          );
        }
        await supabase.auth.admin.updateUserById(store.owner_id, {
          user_metadata: {
            ...ownerMeta,
            store_reviews: [record, ...prevList].slice(0, 150),
          },
        });
      }
    }

    return NextResponse.json({
      ok: true,
      review: record,
      message: "Avaliação enviada! Obrigado por avaliar.",
    });
  } catch (err: any) {
    return NextResponse.json({ error: err?.message || "Erro interno." }, { status: 500 });
  }
}

/**
 * PATCH /api/store/reviews
 * Lojista autenticado pode RESPONDER ou DENUNCIAR uma avaliação da própria loja.
 * Regra: não existe DELETE — lojista não pode apagar avaliações.
 */
export async function PATCH(req: Request) {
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
    const reviewId = String(body.reviewId || "").trim();
    const reply = body.reply !== undefined ? String(body.reply || "").trim().slice(0, 500) : undefined;
    const reportReason =
      body.reportReason !== undefined
        ? String(body.reportReason || "").trim().slice(0, 300)
        : undefined;

    if (!reviewId) {
      return NextResponse.json({ error: "reviewId é obrigatório." }, { status: 400 });
    }

    const updates: Record<string, any> = {};
    if (reply !== undefined) {
      updates.merchant_reply = reply || null;
      updates.merchant_replied_at = reply ? new Date().toISOString() : null;
    }
    if (reportReason !== undefined && reportReason.length > 0) {
      updates.reported = true;
      updates.report_reason = reportReason;
    }

    const { error: updErr } = await supabase
      .from("store_reviews")
      .update(updates)
      .eq("id", reviewId)
      .eq("store_id", store.id);

    if (updErr) {
      const meta = user.user_metadata || {};
      const prevList: ReviewRecord[] = Array.isArray(meta.store_reviews) ? meta.store_reviews : [];
      const nextList = prevList.map((r) =>
        r.id === reviewId && r.store_id === store.id ? { ...r, ...updates } : r
      );
      await supabase.auth.admin.updateUserById(user.id, {
        user_metadata: { ...meta, store_reviews: nextList },
      });
    }

    return NextResponse.json({ ok: true, message: "Avaliação atualizada." });
  } catch (err: any) {
    return NextResponse.json({ error: err?.message || "Erro interno." }, { status: 500 });
  }
}
