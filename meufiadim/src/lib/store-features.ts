export type OrderStatus =
  | "RECEBIDO"
  | "EM_PREPARO"
  | "SAIU_ENTREGA"
  | "ENTREGUE"
  | "CANCELADO";

export const VALID_ORDER_STATUSES: OrderStatus[] = [
  "RECEBIDO",
  "EM_PREPARO",
  "SAIU_ENTREGA",
  "ENTREGUE",
  "CANCELADO",
];

export const ORDER_STATUS_META: Record<
  OrderStatus,
  {
    label: string;
    pickupLabel?: string;
    step: number;
    badgeClass: string;
    dotClass: string;
  }
> = {
  RECEBIDO: {
    label: "Pedido Recebido",
    step: 1,
    badgeClass: "bg-sky-50 text-sky-700 border-sky-200",
    dotClass: "bg-sky-500",
  },
  EM_PREPARO: {
    label: "Em Preparo",
    step: 2,
    badgeClass: "bg-amber-50 text-amber-700 border-amber-200",
    dotClass: "bg-amber-500",
  },
  SAIU_ENTREGA: {
    label: "Saiu para Entrega",
    pickupLabel: "Pronto p/ Retirada",
    step: 3,
    badgeClass: "bg-purple-50 text-purple-700 border-purple-200",
    dotClass: "bg-purple-500",
  },
  ENTREGUE: {
    label: "Entregue",
    pickupLabel: "Retirado",
    step: 4,
    badgeClass: "bg-emerald-50 text-emerald-700 border-emerald-200",
    dotClass: "bg-emerald-500",
  },
  CANCELADO: {
    label: "Cancelado",
    step: 0,
    badgeClass: "bg-rose-50 text-rose-700 border-rose-200",
    dotClass: "bg-rose-500",
  },
};

export function normalizeOrderStatus(status?: string | null): OrderStatus {
  const upper = String(status || "RECEBIDO").toUpperCase().trim() as OrderStatus;
  if (VALID_ORDER_STATUSES.includes(upper)) return upper;
  return "RECEBIDO";
}

export function buildOrderStatusWhatsAppMessage(params: {
  customerName: string;
  storeName: string;
  status: OrderStatus;
  deliveryType?: string | null;
  totalAmount?: number;
}): string {
  const firstName = (params.customerName || "Cliente").split(" ")[0];
  const isPickup = params.deliveryType === "retirada";

  switch (params.status) {
    case "RECEBIDO":
      return `Olá, *${firstName}*! Seu pedido na *${params.storeName}* foi recebido e já está na fila. ✅`;
    case "EM_PREPARO":
      return `👩‍🍳 Olá, *${firstName}*!\n\nSeu pedido na *${params.storeName}* já está *EM PREPARO*! Em breve teremos novidades por aqui.`;
    case "SAIU_ENTREGA":
      return isPickup
        ? `🛍️ Olá, *${firstName}*!\n\nBoas notícias: seu pedido na *${params.storeName}* já está *PRONTO PARA RETIRADA* no balcão!`
        : `🛵 Olá, *${firstName}*!\n\nSeu pedido na *${params.storeName}* *SAIU PARA ENTREGA*! Fique atento(a) ao telefone/campainha.`;
    case "ENTREGUE":
      return `🎉 Pedido *concluído* na *${params.storeName}*, ${firstName}!\n\nMuito obrigado pela preferência. Conte sempre com a gente!`;
    case "CANCELADO":
      return `⚠️ Olá, *${firstName}*.\n\nInformamos que seu pedido na *${params.storeName}* foi *cancelado*. Caso tenha dúvidas, responda esta mensagem para falar com a loja.`;
  }
}

export interface FiadoBillingConfig {
  enabled: boolean;
  remindBeforeDays: number;
  remindOnDueDate: boolean;
  remindOverdueDays: number;
}

export const DEFAULT_FIADO_BILLING_CONFIG: FiadoBillingConfig = {
  enabled: false,
  remindBeforeDays: 1,
  remindOnDueDate: true,
  remindOverdueDays: 3,
};

export interface FiadoCreditPolicy {
  enforceCreditLimit: boolean;
  blockZeroLimit: boolean;
  blockOverdueFiado: boolean;
}

export const DEFAULT_FIADO_CREDIT_POLICY: FiadoCreditPolicy = {
  enforceCreditLimit: true,
  blockZeroLimit: false,
  blockOverdueFiado: false,
};

export type CreditScoreTier = "Excelente" | "Bom" | "Atenção" | "Alto Risco";

export interface CustomerCreditProfile {
  score: number;
  tier: CreditScoreTier;
  badgeClass: string;
  barClass: string;
  creditLimit: number;
  balance: number;
  availableCredit: number | null;
  usagePct: number;
  isOverLimit: boolean;
  isOverdue: boolean;
  overdueDays: number;
  reasons: string[];
}

function getTodayBrIsoDate(now?: Date): string {
  return new Intl.DateTimeFormat("pt-BR", {
    timeZone: "America/Sao_Paulo",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  })
    .format(now || new Date())
    .split("/")
    .reverse()
    .join("-");
}

/**
 * Calcula deterministicamente o Score de Crédito (0–1000) e disponibilidade do cliente no fiado.
 */
export function evaluateCustomerCreditProfile(params: {
  balance: number;
  creditLimit: number;
  dueDate?: string | null;
  totalSalesCount?: number;
  paidEncomendasCount?: number;
  overdueEncomendasCount?: number;
  now?: Date;
}): CustomerCreditProfile {
  const balance = Math.max(0, Number(params.balance || 0));
  const creditLimit = Math.max(0, Number(params.creditLimit || 0));
  const totalSalesCount = Math.max(0, Math.floor(Number(params.totalSalesCount || 0)));
  const paidEncomendasCount = Math.max(0, Math.floor(Number(params.paidEncomendasCount || 0)));
  const overdueEncomendasCount = Math.max(0, Math.floor(Number(params.overdueEncomendasCount || 0)));

  const todayStr = getTodayBrIsoDate(params.now);
  let overdueDays = 0;
  if (balance > 0 && params.dueDate) {
    const dueMs = new Date(`${params.dueDate}T12:00:00Z`).getTime();
    const todayMs = new Date(`${todayStr}T12:00:00Z`).getTime();
    if (Number.isFinite(dueMs) && todayMs > dueMs) {
      overdueDays = Math.round((todayMs - dueMs) / (24 * 60 * 60 * 1000));
    }
  }
  const isOverdue = overdueDays > 0 || overdueEncomendasCount > 0;
  const isOverLimit = creditLimit > 0 && balance > creditLimit;
  const usagePct =
    creditLimit > 0 ? Number(Math.min(100, (balance / creditLimit) * 100).toFixed(1)) : 0;
  const availableCredit =
    creditLimit > 0 ? Number(Math.max(0, creditLimit - balance).toFixed(2)) : null;

  let score = 700;
  const reasons: string[] = [];

  if (overdueDays > 0) {
    const penalty = 220 + Math.min(150, overdueDays * 10);
    score -= penalty;
    reasons.push(`Fiado vencido há ${overdueDays} dia(s)`);
  }
  if (overdueEncomendasCount > 0) {
    score -= Math.min(200, overdueEncomendasCount * 100);
    reasons.push(`${overdueEncomendasCount} encomenda(s) em atraso`);
  }
  if (creditLimit > 0) {
    if (balance > creditLimit) {
      score -= 180;
      reasons.push("Limite de crédito ultrapassado");
    } else if (usagePct >= 90) {
      score -= 90;
      reasons.push("Uso acima de 90% do limite");
    } else if (usagePct <= 50 && !isOverdue) {
      score += 50;
      reasons.push("Uso saudável do limite");
    }
  }

  const positiveOps = totalSalesCount + paidEncomendasCount * 2;
  if (positiveOps > 0) {
    score += Math.min(200, positiveOps * 15);
    if (!isOverdue) {
      reasons.push(`${totalSalesCount + paidEncomendasCount} registro(s) na loja`);
    }
  }

  if (balance === 0 && !isOverdue) {
    score += 40;
    if (reasons.length === 0) reasons.push("Sem pendências em aberto");
  }

  score = Math.max(50, Math.min(1000, Math.round(score)));

  let tier: CreditScoreTier = "Bom";
  let badgeClass = "bg-sky-50 text-sky-700 border-sky-200";
  let barClass = "bg-sky-500";

  if (score >= 800) {
    tier = "Excelente";
    badgeClass = "bg-emerald-50 text-emerald-700 border-emerald-200";
    barClass = "bg-emerald-500";
  } else if (score >= 600) {
    tier = "Bom";
    badgeClass = "bg-sky-50 text-sky-700 border-sky-200";
    barClass = "bg-sky-500";
  } else if (score >= 400) {
    tier = "Atenção";
    badgeClass = "bg-amber-50 text-amber-800 border-amber-200";
    barClass = "bg-amber-500";
  } else {
    tier = "Alto Risco";
    badgeClass = "bg-rose-50 text-rose-700 border-rose-200";
    barClass = "bg-rose-500";
  }

  return {
    score,
    tier,
    badgeClass,
    barClass,
    creditLimit,
    balance,
    availableCredit,
    usagePct,
    isOverLimit,
    isOverdue,
    overdueDays,
    reasons,
  };
}

/**
 * Valida se uma nova compra no fiado pode ser aprovada segundo a política da loja.
 */
export function validateFiadoPurchase(params: {
  balance: number;
  creditLimit: number;
  dueDate?: string | null;
  purchaseAmount: number;
  policy?: Partial<FiadoCreditPolicy> | null;
  now?: Date;
}): {
  allowed: boolean;
  reason: string | null;
  code: "OK" | "OVER_LIMIT" | "ZERO_LIMIT" | "OVERDUE";
  availableCredit: number | null;
  projectedBalance: number;
} {
  const policy: FiadoCreditPolicy = {
    ...DEFAULT_FIADO_CREDIT_POLICY,
    ...(params.policy || {}),
  };

  const balance = Math.max(0, Number(params.balance || 0));
  const creditLimit = Math.max(0, Number(params.creditLimit || 0));
  const purchaseAmount = Math.max(0, Number(params.purchaseAmount || 0));
  const projectedBalance = Number((balance + purchaseAmount).toFixed(2));
  const availableCredit =
    creditLimit > 0 ? Number(Math.max(0, creditLimit - balance).toFixed(2)) : null;

  if (policy.blockOverdueFiado && balance > 0 && params.dueDate) {
    const todayStr = getTodayBrIsoDate(params.now);
    if (params.dueDate < todayStr) {
      return {
        allowed: false,
        code: "OVERDUE",
        reason:
          "Fiado travado automaticamente: existe saldo vencido em aberto. Quite o valor em atraso ou escolha outra forma de pagamento.",
        availableCredit,
        projectedBalance,
      };
    }
  }

  if (policy.blockZeroLimit && creditLimit <= 0) {
    return {
      allowed: false,
      code: "ZERO_LIMIT",
      reason:
        "Fiado travado: cliente ainda não possui limite de crédito liberado nesta loja. Solicite ao lojista ou pague com Pix, Cartão ou Dinheiro.",
      availableCredit: 0,
      projectedBalance,
    };
  }

  if (policy.enforceCreditLimit && creditLimit > 0 && projectedBalance > creditLimit) {
    const fmt = (v: number) => `R$ ${v.toFixed(2).replace(".", ",")}`;
    return {
      allowed: false,
      code: "OVER_LIMIT",
      reason: `Limite de fiado excedido! Limite: ${fmt(creditLimit)} • Saldo atual: ${fmt(balance)} • Disponível: ${fmt(availableCredit ?? 0)}. Escolha Pix, Cartão ou Dinheiro.`,
      availableCredit,
      projectedBalance,
    };
  }

  return {
    allowed: true,
    code: "OK",
    reason: null,
    availableCredit,
    projectedBalance,
  };
}

export interface StoreCoupon {
  id: string;
  code: string;
  discountType: "percent" | "fixed";
  discountValue: number;
  minOrder: number;
  active: boolean;
  usesCount: number;
  createdAt?: string;
}

export interface LoyaltyConfig {
  enabled: boolean;
  targetOrders: number;
  rewardAmount: number;
}

export const DEFAULT_LOYALTY_CONFIG: LoyaltyConfig = {
  enabled: false,
  targetOrders: 10,
  rewardAmount: 15,
};

/**
 * Calcula descontos de cupom e fidelidade com total segurança determinística.
 * Nunca permite que o desconto ultrapasse o subtotal dos produtos.
 */
export function computeOrderDiscounts(params: {
  subtotal: number;
  freightFee: number;
  comboDiscount?: number;
  coupon?: StoreCoupon | null;
  loyaltyConfig?: LoyaltyConfig | null;
  customerPoints?: number;
  redeemLoyalty?: boolean;
}) {
  const subtotal = Math.max(0, Number(params.subtotal || 0));
  const freightFee = Math.max(0, Number(params.freightFee || 0));
  const comboDiscount = Number(
    Math.min(subtotal, Math.max(0, Number(params.comboDiscount || 0))).toFixed(2)
  );
  const subtotalAfterCombo = Number(Math.max(0, subtotal - comboDiscount).toFixed(2));
  let couponDiscount = 0;
  let couponError: string | null = null;
  let appliedCouponCode: string | null = null;

  if (params.coupon) {
    const c = params.coupon;
    if (!c.active) {
      couponError = "Este cupom está pausado no momento.";
    } else if (subtotalAfterCombo < Number(c.minOrder || 0)) {
      couponError = `Este cupom exige compra mínima de R$ ${Number(c.minOrder).toFixed(2).replace(".", ",")} em produtos.`;
    } else {
      const raw =
        c.discountType === "percent"
          ? (subtotalAfterCombo * Number(c.discountValue || 0)) / 100
          : Number(c.discountValue || 0);
      couponDiscount = Number(Math.min(subtotalAfterCombo, Math.max(0, raw)).toFixed(2));
      appliedCouponCode = c.code.toUpperCase();
    }
  }

  let loyaltyRewardUsed = 0;
  let pointsRedeemed = 0;
  const lc = params.loyaltyConfig;
  const pts = Math.max(0, Math.floor(Number(params.customerPoints || 0)));

  if (params.redeemLoyalty && lc?.enabled && pts >= lc.targetOrders) {
    const remainingSubtotal = Math.max(0, subtotalAfterCombo - couponDiscount);
    loyaltyRewardUsed = Number(
      Math.min(remainingSubtotal, Math.max(0, Number(lc.rewardAmount || 0))).toFixed(2)
    );
    if (loyaltyRewardUsed > 0) {
      pointsRedeemed = lc.targetOrders;
    }
  }

  const totalDiscount = Number(
    (comboDiscount + couponDiscount + loyaltyRewardUsed).toFixed(2)
  );
  const finalTotal = Number(Math.max(0, subtotal - totalDiscount + freightFee).toFixed(2));

  return {
    subtotal,
    freightFee,
    comboDiscount,
    couponDiscount,
    appliedCouponCode,
    couponError,
    loyaltyRewardUsed,
    pointsRedeemed,
    totalDiscount,
    finalTotal,
  };
}

export interface ComboItem {
  productId: string;
  qty: number;
}

export interface StoreCombo {
  id: string;
  name: string;
  description?: string;
  items: ComboItem[];
  discountType: "percent" | "fixed" | "combo_price";
  discountValue: number;
  active: boolean;
  imageUrl?: string | null;
  createdAt?: string;
}

export interface ComboUnitPricing {
  originalPrice: number;
  comboPrice: number;
  savings: number;
  savingsPercent: number;
  isCompleteInCatalog: boolean;
  allInStock: boolean;
}

/**
 * Calcula preço original e preço promocional de 1 unidade de um Kit/Combo usando o catálogo oficial.
 */
export function computeComboUnitPricing(
  combo: StoreCombo,
  productsById: Map<string, { id: string; name: string; price: number; stock?: number | null }>
): ComboUnitPricing {
  let originalPrice = 0;
  let isCompleteInCatalog = Array.isArray(combo.items) && combo.items.length > 0;
  let allInStock = isCompleteInCatalog;

  for (const item of combo.items || []) {
    const prod = productsById.get(item.productId);
    const reqQty = Math.max(1, Math.round(Number(item.qty || 1)));
    if (!prod) {
      isCompleteInCatalog = false;
      allInStock = false;
      continue;
    }
    originalPrice += Number(prod.price || 0) * reqQty;
    if (prod.stock !== null && prod.stock !== undefined && Number(prod.stock) < reqQty) {
      allInStock = false;
    }
  }

  originalPrice = Number(originalPrice.toFixed(2));
  if (!isCompleteInCatalog || originalPrice <= 0) {
    return {
      originalPrice: 0,
      comboPrice: 0,
      savings: 0,
      savingsPercent: 0,
      isCompleteInCatalog: false,
      allInStock: false,
    };
  }

  let savings = 0;
  const val = Math.max(0, Number(combo.discountValue || 0));
  if (combo.discountType === "percent") {
    savings = (originalPrice * Math.min(90, val)) / 100;
  } else if (combo.discountType === "combo_price") {
    savings = Math.max(0, originalPrice - val);
  } else {
    savings = val;
  }

  savings = Number(Math.min(originalPrice, Math.max(0, savings)).toFixed(2));
  const comboPrice = Number(Math.max(0, originalPrice - savings).toFixed(2));
  const savingsPercent =
    originalPrice > 0 ? Math.round((savings / originalPrice) * 100) : 0;

  return {
    originalPrice,
    comboPrice,
    savings,
    savingsPercent,
    isCompleteInCatalog,
    allInStock,
  };
}

export interface AppliedComboSummary {
  comboId: string;
  comboName: string;
  count: number;
  unitSavings: number;
  totalSavings: number;
}

/**
 * Detecta automaticamente quais Kits/Combos foram completados pelos itens do carrinho/pedido
 * e calcula o desconto total sem permitir desconto duplicado sobre o mesmo item.
 */
export function calculateAutoComboDiscounts(params: {
  items: Array<{ productId: string; qty: number; price?: number }>;
  combos: StoreCombo[];
  productsById: Map<string, { id: string; name: string; price: number; stock?: number | null }>;
}): {
  comboDiscount: number;
  appliedCombos: AppliedComboSummary[];
} {
  const remainingQty = new Map<string, number>();
  for (const item of params.items || []) {
    if (!item.productId || Number(item.qty) <= 0) continue;
    remainingQty.set(
      item.productId,
      (remainingQty.get(item.productId) || 0) + Math.max(0, Math.round(Number(item.qty)))
    );
  }

  const rankedCombos = (params.combos || [])
    .filter((c) => c.active && Array.isArray(c.items) && c.items.length > 0)
    .map((combo) => ({
      combo,
      pricing: computeComboUnitPricing(combo, params.productsById),
    }))
    .filter((entry) => entry.pricing.isCompleteInCatalog && entry.pricing.savings > 0)
    .sort((a, b) => b.pricing.savings - a.pricing.savings);

  const appliedCombos: AppliedComboSummary[] = [];
  let comboDiscount = 0;

  for (const { combo, pricing } of rankedCombos) {
    // Agrupa itens duplicados dentro do próprio combo, caso existam
    const requiredByProd = new Map<string, number>();
    for (const ci of combo.items) {
      requiredByProd.set(
        ci.productId,
        (requiredByProd.get(ci.productId) || 0) + Math.max(1, Math.round(Number(ci.qty || 1)))
      );
    }

    let possibleSets = Infinity;
    for (const [prodId, reqQty] of requiredByProd.entries()) {
      const avail = remainingQty.get(prodId) || 0;
      possibleSets = Math.min(possibleSets, Math.floor(avail / reqQty));
    }

    if (!Number.isFinite(possibleSets) || possibleSets <= 0) continue;

    // Consome os itens usados por esse combo
    for (const [prodId, reqQty] of requiredByProd.entries()) {
      remainingQty.set(prodId, (remainingQty.get(prodId) || 0) - possibleSets * reqQty);
    }

    const totalSavings = Number((pricing.savings * possibleSets).toFixed(2));
    comboDiscount = Number((comboDiscount + totalSavings).toFixed(2));
    appliedCombos.push({
      comboId: combo.id,
      comboName: combo.name,
      count: possibleSets,
      unitSavings: pricing.savings,
      totalSavings,
    });
  }

  return {
    comboDiscount,
    appliedCombos,
  };
}

export interface MagicCartItem {
  productId: string;
  qty: number;
}

/**
 * Codifica uma lista de produtos para abrir a sacola da vitrine já preenchida (?cart=id:qty,...).
 */
export function encodeMagicCartUrl(params: {
  baseUrl: string;
  storeSlug: string;
  items: MagicCartItem[];
  couponCode?: string | null;
  deliveryType?: "entrega" | "retirada" | null;
}): string {
  const cleanBase = (params.baseUrl || "https://meufiadimdigital.vercel.app").replace(/\/$/, "");
  const cleanSlug = String(params.storeSlug || "").replace(/^\/+|\/+$/g, "");
  const encodedCart = (params.items || [])
    .filter((i) => i.productId && Number(i.qty) > 0)
    .slice(0, 20)
    .map((i) => `${encodeURIComponent(i.productId)}:${Math.max(1, Math.min(50, Math.round(i.qty)))}`)
    .join(",");

  const search = new URLSearchParams();
  if (encodedCart) search.set("cart", encodedCart);
  if (params.couponCode && params.couponCode.trim()) {
    search.set("coupon", params.couponCode.trim().toUpperCase());
  }
  if (params.deliveryType === "entrega" || params.deliveryType === "retirada") {
    search.set("delivery", params.deliveryType);
  }

  const qs = search.toString();
  return `${cleanBase}/${cleanSlug}${qs ? `?${qs}` : ""}`;
}

/**
 * Decodifica o query param `?cart=id1:qty,id2:qty` de forma segura na vitrine pública.
 */
export function parseMagicCartParam(cartParam?: string | null): MagicCartItem[] {
  if (!cartParam || typeof cartParam !== "string") return [];
  const items: MagicCartItem[] = [];
  for (const token of cartParam.split(",").slice(0, 25)) {
    const [rawId, rawQty] = token.split(":");
    const productId = decodeURIComponent((rawId || "").trim());
    const qty = Math.max(1, Math.min(50, Math.round(Number(rawQty || 1) || 1)));
    if (productId && /^[a-zA-Z0-9_-]{4,80}$/.test(productId)) {
      items.push({ productId, qty });
    }
  }
  return items;
}
