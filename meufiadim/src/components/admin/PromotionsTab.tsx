"use client";

import React, { useEffect, useMemo, useState } from "react";
import {
  Tag,
  Award,
  Plus,
  Trash2,
  Power,
  Loader2,
  CheckCircle2,
  Percent,
  DollarSign,
  Gift,
  Minus,
} from "lucide-react";
import { supabase } from "@/lib/supabase";
import { formatBRL } from "@/lib/whatsapp";
import {
  DEFAULT_LOYALTY_CONFIG,
  computeComboUnitPricing,
  type ComboItem,
  type LoyaltyConfig,
  type StoreCombo,
  type StoreCoupon,
} from "@/lib/store-features";

interface CatalogProduct {
  id: string;
  name: string;
  price: number;
  stock: number;
  category?: string;
}

interface PromotionsTabProps {
  products?: CatalogProduct[];
}

export function PromotionsTab({ products = [] }: PromotionsTabProps) {
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [coupons, setCoupons] = useState<StoreCoupon[]>([]);
  const [combos, setCombos] = useState<StoreCombo[]>([]);
  const [loyalty, setLoyalty] = useState<LoyaltyConfig>(DEFAULT_LOYALTY_CONFIG);
  const [feedback, setFeedback] = useState<string | null>(null);

  // Novo cupom
  const [code, setCode] = useState("");
  const [discountType, setDiscountType] = useState<"percent" | "fixed">("percent");
  const [discountValue, setDiscountValue] = useState("");
  const [minOrder, setMinOrder] = useState("");

  // Novo Kit / Combo
  const [comboName, setComboName] = useState("");
  const [comboDesc, setComboDesc] = useState("");
  const [comboDiscountType, setComboDiscountType] = useState<
    "percent" | "fixed" | "combo_price"
  >("percent");
  const [comboDiscountValue, setComboDiscountValue] = useState("");
  const [comboItems, setComboItems] = useState<ComboItem[]>([]);
  const [selectedComboProductId, setSelectedComboProductId] = useState("");

  const productsById = useMemo(
    () => new Map(products.map((p) => [p.id, p])),
    [products]
  );

  const comboPreview = useMemo(() => {
    const val = Number((comboDiscountValue || "0").replace(",", "."));
    return computeComboUnitPricing(
      {
        id: "preview",
        name: comboName || "Combo",
        items: comboItems,
        discountType: comboDiscountType,
        discountValue: Number.isFinite(val) ? val : 0,
        active: true,
      },
      productsById
    );
  }, [comboName, comboItems, comboDiscountType, comboDiscountValue, productsById]);

  async function loadPromos() {
    setLoading(true);
    try {
      const {
        data: { session },
      } = await supabase.auth.getSession();
      if (!session?.access_token) return;
      const res = await fetch("/api/store/promotions", {
        headers: { Authorization: `Bearer ${session.access_token}` },
      });
      const data = await res.json();
      if (res.ok && data.ok) {
        setCoupons(data.coupons || []);
        setCombos(data.combos || []);
        setLoyalty(data.loyaltyConfig || DEFAULT_LOYALTY_CONFIG);
      }
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    loadPromos();
  }, []);

  async function callPromoApi(payload: Record<string, any>, successText: string) {
    setSaving(true);
    setFeedback(null);
    try {
      const {
        data: { session },
      } = await supabase.auth.getSession();
      if (!session?.access_token) return;
      const res = await fetch("/api/store/promotions", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${session.access_token}`,
        },
        body: JSON.stringify(payload),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Erro ao salvar promoção.");
      setCoupons(data.coupons || []);
      if (data.combos) setCombos(data.combos);
      setLoyalty(data.loyaltyConfig || DEFAULT_LOYALTY_CONFIG);
      setFeedback(successText);
    } catch (err: any) {
      alert(err?.message || "Erro ao atualizar promoções.");
    } finally {
      setSaving(false);
    }
  }

  async function handleCreateCoupon(e: React.FormEvent) {
    e.preventDefault();
    await callPromoApi(
      {
        action: "create_coupon",
        code,
        discountType,
        discountValue: Number(discountValue.replace(",", ".")),
        minOrder: Number((minOrder || "0").replace(",", ".")),
      },
      `Cupom ${code.toUpperCase()} criado com sucesso!`
    );
    setCode("");
    setDiscountValue("");
    setMinOrder("");
  }

  function handleAddComboProduct() {
    if (!selectedComboProductId) return;
    setComboItems((prev) => {
      const existing = prev.find((i) => i.productId === selectedComboProductId);
      if (existing) {
        return prev.map((i) =>
          i.productId === selectedComboProductId
            ? { ...i, qty: Math.min(50, i.qty + 1) }
            : i
        );
      }
      return [...prev, { productId: selectedComboProductId, qty: 1 }];
    });
    setSelectedComboProductId("");
  }

  async function handleCreateCombo(e: React.FormEvent) {
    e.preventDefault();
    if (comboItems.length === 0) {
      alert("Adicione pelo menos 1 produto ao Kit/Combo.");
      return;
    }
    await callPromoApi(
      {
        action: "create_combo",
        name: comboName,
        description: comboDesc,
        items: comboItems,
        discountType: comboDiscountType,
        discountValue: Number((comboDiscountValue || "0").replace(",", ".")),
      },
      `Kit/Combo "${comboName}" criado com sucesso!`
    );
    setComboName("");
    setComboDesc("");
    setComboDiscountValue("");
    setComboItems([]);
  }

  if (loading) {
    return (
      <div className="bg-white rounded-[32px] p-10 text-center border border-slate-200/70">
        <Loader2 className="w-7 h-7 animate-spin text-emerald-600 mx-auto mb-2" />
        <p className="text-xs font-bold text-slate-400">Carregando cupons e fidelidade...</p>
      </div>
    );
  }

  return (
    <div className="space-y-5">
      {feedback && (
        <div className="p-3.5 rounded-2xl bg-emerald-50 border border-emerald-200 text-emerald-800 text-xs font-bold flex items-center gap-2">
          <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
          <span>{feedback}</span>
        </div>
      )}

      {/* PROGRAMA DE FIDELIDADE DIGITAL */}
      <div className="bg-white rounded-[32px] p-6 sm:p-7 border border-slate-200/70 shadow-sm shadow-slate-200/40 space-y-4">
        <div className="flex items-start justify-between gap-4">
          <div>
            <span className="inline-flex items-center gap-1.5 text-[10px] font-black uppercase px-2.5 py-0.5 rounded-full bg-amber-100 text-amber-800 border border-amber-200">
              <Award className="w-3 h-3" />
              Retenção de Clientes
            </span>
            <h2 className="font-extrabold text-lg text-slate-900 mt-1.5 tracking-tight">
              Cartão Fidelidade Digital (por Celular)
            </h2>
            <p className="text-xs text-slate-500 mt-0.5">
              A cada pedido confirmado na vitrine, o cliente ganha 1 carimbo. Ao completar a meta, ganha desconto automático!
            </p>
          </div>
        </div>

        <label className="flex items-center justify-between p-4 rounded-2xl bg-slate-50 border border-slate-200/70 cursor-pointer">
          <div>
            <span className="text-xs font-extrabold text-slate-900 block">
              Ativar Programa de Fidelidade na vitrine
            </span>
            <span className="text-[11px] text-slate-500">
              Clientes veem os carimbos acumulados dentro da conta deles
            </span>
          </div>
          <input
            type="checkbox"
            checked={loyalty.enabled}
            onChange={(e) => setLoyalty((prev) => ({ ...prev, enabled: e.target.checked }))}
            className="w-5 h-5 accent-emerald-600 rounded cursor-pointer"
          />
        </label>

        <div className="grid grid-cols-2 gap-3 text-xs">
          <div className="p-3.5 rounded-2xl bg-slate-50 border border-slate-200/70 space-y-1.5">
            <label className="font-bold text-slate-700 block">
              Meta de compras (carimbos)
            </label>
            <input
              type="number"
              min={2}
              max={50}
              value={loyalty.targetOrders}
              onChange={(e) =>
                setLoyalty((prev) => ({
                  ...prev,
                  targetOrders: Math.max(2, Number(e.target.value || 10)),
                }))
              }
              className="w-full px-3 py-2 rounded-xl bg-white border border-slate-200 font-bold text-slate-900"
            />
          </div>

          <div className="p-3.5 rounded-2xl bg-slate-50 border border-slate-200/70 space-y-1.5">
            <label className="font-bold text-slate-700 block">
              Prêmio em desconto (R$)
            </label>
            <input
              type="number"
              min={1}
              step="0.5"
              value={loyalty.rewardAmount}
              onChange={(e) =>
                setLoyalty((prev) => ({
                  ...prev,
                  rewardAmount: Math.max(1, Number(e.target.value || 15)),
                }))
              }
              className="w-full px-3 py-2 rounded-xl bg-white border border-slate-200 font-bold text-slate-900"
            />
          </div>
        </div>

        <button
          type="button"
          disabled={saving}
          onClick={() =>
            callPromoApi(
              { action: "save_loyalty", loyaltyConfig: loyalty },
              "Programa de fidelidade atualizado!"
            )
          }
          className="px-5 py-3 rounded-2xl bg-slate-900 hover:bg-slate-800 text-white font-extrabold text-xs active:scale-[0.98] transition disabled:opacity-50"
        >
          {saving ? "Salvando..." : "Salvar Fidelidade"}
        </button>
      </div>

      {/* CRIAR NOVO CUPOM */}
      <form
        onSubmit={handleCreateCoupon}
        className="bg-white rounded-[32px] p-6 sm:p-7 border border-slate-200/70 shadow-sm shadow-slate-200/40 space-y-4"
      >
        <div>
          <h3 className="font-extrabold text-base text-slate-900 flex items-center gap-2">
            <Tag className="w-4 h-4 text-emerald-600" />
            Criar Cupom de Desconto
          </h3>
          <p className="text-xs text-slate-500 mt-0.5">
            Ex.: BEMVINDO10 (10% off) ou VIP15 (R$ 15 off)
          </p>
        </div>

        <div className="grid sm:grid-cols-2 gap-3 text-xs">
          <input
            type="text"
            required
            placeholder="Código (ex: BEMVINDO10)"
            value={code}
            onChange={(e) => setCode(e.target.value.toUpperCase().replace(/\s+/g, ""))}
            className="px-4 py-3 rounded-2xl bg-slate-50 border border-slate-200 font-extrabold uppercase text-slate-900 placeholder:normal-case placeholder:font-medium"
          />

          <div className="flex gap-2">
            <button
              type="button"
              onClick={() => setDiscountType("percent")}
              className={`flex-1 py-2.5 px-3 rounded-2xl font-extrabold border flex items-center justify-center gap-1 transition ${
                discountType === "percent"
                  ? "bg-emerald-50 text-emerald-800 border-emerald-300"
                  : "bg-slate-50 text-slate-500 border-slate-200"
              }`}
            >
              <Percent className="w-3.5 h-3.5" />
              Porcentagem
            </button>
            <button
              type="button"
              onClick={() => setDiscountType("fixed")}
              className={`flex-1 py-2.5 px-3 rounded-2xl font-extrabold border flex items-center justify-center gap-1 transition ${
                discountType === "fixed"
                  ? "bg-emerald-50 text-emerald-800 border-emerald-300"
                  : "bg-slate-50 text-slate-500 border-slate-200"
              }`}
            >
              <DollarSign className="w-3.5 h-3.5" />
              Valor Fixo
            </button>
          </div>

          <input
            type="text"
            inputMode="decimal"
            required
            placeholder={discountType === "percent" ? "Desconto em % (ex: 10)" : "Desconto em R$ (ex: 15,00)"}
            value={discountValue}
            onChange={(e) => setDiscountValue(e.target.value)}
            className="px-4 py-3 rounded-2xl bg-slate-50 border border-slate-200 font-bold text-slate-900"
          />

          <input
            type="text"
            inputMode="decimal"
            placeholder="Pedido mínimo em R$ (opcional)"
            value={minOrder}
            onChange={(e) => setMinOrder(e.target.value)}
            className="px-4 py-3 rounded-2xl bg-slate-50 border border-slate-200 font-bold text-slate-900"
          />
        </div>

        <button
          type="submit"
          disabled={saving}
          className="inline-flex items-center gap-2 px-5 py-3 rounded-2xl bg-emerald-600 hover:bg-emerald-500 text-white font-extrabold text-xs shadow-md shadow-emerald-600/20 active:scale-[0.98] transition disabled:opacity-50"
        >
          <Plus className="w-4 h-4" />
          <span>Criar Cupom</span>
        </button>
      </form>

      {/* LISTA DE CUPONS */}
      <div className="bg-white rounded-[32px] p-6 sm:p-7 border border-slate-200/70 shadow-sm shadow-slate-200/40 space-y-3">
        <h3 className="font-extrabold text-sm text-slate-900">
          Cupons Cadastrados ({coupons.length})
        </h3>

        {coupons.length === 0 ? (
          <p className="text-xs text-slate-400">
            Nenhum cupom cadastrado ainda. Crie acima para divulgar aos clientes!
          </p>
        ) : (
          <div className="space-y-2.5">
            {coupons.map((c) => (
              <div
                key={c.id}
                className="p-3.5 rounded-2xl bg-slate-50 border border-slate-200/70 flex items-center justify-between gap-3"
              >
                <div>
                  <div className="flex items-center gap-2">
                    <span className="px-2.5 py-1 rounded-xl bg-slate-900 text-white font-black text-xs tracking-wide">
                      {c.code}
                    </span>
                    <span
                      className={`text-[10px] font-black px-2 py-0.5 rounded-full ${
                        c.active
                          ? "bg-emerald-100 text-emerald-700"
                          : "bg-slate-200 text-slate-600"
                      }`}
                    >
                      {c.active ? "Ativo" : "Pausado"}
                    </span>
                  </div>
                  <p className="text-xs font-semibold text-slate-600 mt-1">
                    {c.discountType === "percent"
                      ? `${c.discountValue}% de desconto`
                      : `${formatBRL(c.discountValue)} de desconto`}
                    {c.minOrder > 0 ? ` • Mínimo ${formatBRL(c.minOrder)}` : ""}
                    {` • ${c.usesCount} uso(s)`}
                  </p>
                </div>

                <div className="flex items-center gap-1.5">
                  <button
                    type="button"
                    disabled={saving}
                    onClick={() =>
                      callPromoApi(
                        { action: "toggle_coupon", couponId: c.id },
                        `Cupom ${c.code} ${c.active ? "pausado" : "ativado"}!`
                      )
                    }
                    title={c.active ? "Pausar cupom" : "Ativar cupom"}
                    className={`p-2.5 rounded-xl transition ${
                      c.active
                        ? "bg-emerald-100 text-emerald-700 hover:bg-emerald-200"
                        : "bg-slate-200 text-slate-600 hover:bg-slate-300"
                    }`}
                  >
                    <Power className="w-4 h-4" />
                  </button>
                  <button
                    type="button"
                    disabled={saving}
                    onClick={() =>
                      callPromoApi(
                        { action: "delete_coupon", couponId: c.id },
                        `Cupom ${c.code} removido.`
                      )
                    }
                    title="Excluir cupom"
                    className="p-2.5 rounded-xl text-rose-500 hover:bg-rose-50 transition"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* CRIAR KIT / COMBO PROMOCIONAL */}
      <form
        onSubmit={handleCreateCombo}
        className="bg-white rounded-[32px] p-6 sm:p-7 border border-slate-200/70 shadow-sm shadow-slate-200/40 space-y-4"
      >
        <div>
          <span className="inline-flex items-center gap-1.5 text-[10px] font-black uppercase px-2.5 py-0.5 rounded-full bg-purple-100 text-purple-800 border border-purple-200">
            <Gift className="w-3 h-3" />
            Ticket Médio Maior
          </span>
          <h3 className="font-extrabold text-base text-slate-900 mt-1.5">
            Criar Kit / Combo com Desconto Automático
          </h3>
          <p className="text-xs text-slate-500 mt-0.5">
            Ex.: Combo Família (2 Lanches + 1 Refri). Quando o cliente coloca os itens na sacola ou clica no combo, o desconto entra automático.
          </p>
        </div>

        <div className="grid sm:grid-cols-2 gap-3 text-xs">
          <input
            type="text"
            required
            placeholder="Nome do Kit/Combo (ex: Combo Família)"
            value={comboName}
            onChange={(e) => setComboName(e.target.value)}
            className="px-4 py-3 rounded-2xl bg-slate-50 border border-slate-200 font-bold text-slate-900"
          />
          <input
            type="text"
            placeholder="Descrição curta (opcional)"
            value={comboDesc}
            onChange={(e) => setComboDesc(e.target.value)}
            className="px-4 py-3 rounded-2xl bg-slate-50 border border-slate-200 font-semibold text-slate-900"
          />
        </div>

        {/* Seletor de produtos do combo */}
        <div className="p-4 rounded-2xl bg-slate-50 border border-slate-200/80 space-y-3">
          <label className="text-xs font-extrabold text-slate-700 block">
            Produtos incluídos no Kit/Combo
          </label>
          <div className="flex gap-2">
            <select
              value={selectedComboProductId}
              onChange={(e) => setSelectedComboProductId(e.target.value)}
              className="flex-1 px-3 py-2.5 rounded-xl bg-white border border-slate-200 text-xs font-semibold text-slate-800"
            >
              <option value="">Selecione um produto do catálogo...</option>
              {products.map((p) => (
                <option key={p.id} value={p.id}>
                  {p.name} ({formatBRL(p.price)})
                </option>
              ))}
            </select>
            <button
              type="button"
              onClick={handleAddComboProduct}
              disabled={!selectedComboProductId}
              className="px-4 py-2.5 rounded-xl bg-slate-900 text-white text-xs font-extrabold disabled:opacity-40 shrink-0"
            >
              + Incluir
            </button>
          </div>

          {comboItems.length > 0 && (
            <div className="space-y-2">
              {comboItems.map((ci) => {
                const prod = productsById.get(ci.productId);
                return (
                  <div
                    key={ci.productId}
                    className="flex items-center justify-between gap-2 p-2.5 rounded-xl bg-white border border-slate-200 text-xs"
                  >
                    <div className="min-w-0">
                      <p className="font-bold text-slate-900 truncate">
                        {prod?.name || "Produto"}
                      </p>
                      <p className="text-[11px] text-slate-500">
                        {prod ? formatBRL(prod.price * ci.qty) : "—"}
                      </p>
                    </div>
                    <div className="flex items-center gap-1.5 shrink-0">
                      <button
                        type="button"
                        onClick={() =>
                          setComboItems((prev) =>
                            prev
                              .map((i) =>
                                i.productId === ci.productId ? { ...i, qty: i.qty - 1 } : i
                              )
                              .filter((i) => i.qty > 0)
                          )
                        }
                        className="w-7 h-7 rounded-lg bg-slate-100 flex items-center justify-center text-slate-700"
                      >
                        <Minus className="w-3.5 h-3.5" />
                      </button>
                      <span className="w-6 text-center font-black">{ci.qty}</span>
                      <button
                        type="button"
                        onClick={() =>
                          setComboItems((prev) =>
                            prev.map((i) =>
                              i.productId === ci.productId ? { ...i, qty: i.qty + 1 } : i
                            )
                          )
                        }
                        className="w-7 h-7 rounded-lg bg-slate-100 flex items-center justify-center text-slate-700"
                      >
                        <Plus className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>

        {/* Regra de desconto do combo */}
        <div className="grid sm:grid-cols-3 gap-2 text-xs">
          <button
            type="button"
            onClick={() => setComboDiscountType("percent")}
            className={`py-2.5 px-3 rounded-2xl font-extrabold border transition ${
              comboDiscountType === "percent"
                ? "bg-purple-50 text-purple-800 border-purple-300"
                : "bg-slate-50 text-slate-500 border-slate-200"
            }`}
          >
            % de Desconto
          </button>
          <button
            type="button"
            onClick={() => setComboDiscountType("fixed")}
            className={`py-2.5 px-3 rounded-2xl font-extrabold border transition ${
              comboDiscountType === "fixed"
                ? "bg-purple-50 text-purple-800 border-purple-300"
                : "bg-slate-50 text-slate-500 border-slate-200"
            }`}
          >
            R$ de Desconto
          </button>
          <button
            type="button"
            onClick={() => setComboDiscountType("combo_price")}
            className={`py-2.5 px-3 rounded-2xl font-extrabold border transition ${
              comboDiscountType === "combo_price"
                ? "bg-purple-50 text-purple-800 border-purple-300"
                : "bg-slate-50 text-slate-500 border-slate-200"
            }`}
          >
            Preço Fechado (R$)
          </button>
        </div>

        <div className="grid sm:grid-cols-2 gap-3 items-center text-xs">
          <input
            type="text"
            inputMode="decimal"
            required
            placeholder={
              comboDiscountType === "percent"
                ? "Desconto em % (ex: 15)"
                : comboDiscountType === "fixed"
                ? "Desconto em R$ (ex: 10,00)"
                : "Preço final do combo (ex: 49,90)"
            }
            value={comboDiscountValue}
            onChange={(e) => setComboDiscountValue(e.target.value)}
            className="px-4 py-3 rounded-2xl bg-slate-50 border border-slate-200 font-bold text-slate-900"
          />

          {comboPreview.isCompleteInCatalog && (
            <div className="px-4 py-2.5 rounded-2xl bg-purple-50 border border-purple-200 text-purple-900">
              <span className="text-[11px] text-purple-700 line-through mr-2">
                De {formatBRL(comboPreview.originalPrice)}
              </span>
              <strong className="text-sm font-black">
                Por {formatBRL(comboPreview.comboPrice)}
              </strong>
              <span className="block text-[10px] font-bold text-emerald-700">
                Economia automática de {formatBRL(comboPreview.savings)} ({comboPreview.savingsPercent}%)
              </span>
            </div>
          )}
        </div>

        <button
          type="submit"
          disabled={saving || comboItems.length === 0}
          className="inline-flex items-center gap-2 px-5 py-3 rounded-2xl bg-purple-600 hover:bg-purple-500 text-white font-extrabold text-xs shadow-md shadow-purple-600/20 active:scale-[0.98] transition disabled:opacity-50"
        >
          <Plus className="w-4 h-4" />
          <span>Salvar Kit / Combo</span>
        </button>
      </form>

      {/* LISTA DE KITS / COMBOS */}
      <div className="bg-white rounded-[32px] p-6 sm:p-7 border border-slate-200/70 shadow-sm shadow-slate-200/40 space-y-3">
        <h3 className="font-extrabold text-sm text-slate-900">
          Kits & Combos Cadastrados ({combos.length})
        </h3>

        {combos.length === 0 ? (
          <p className="text-xs text-slate-400">
            Nenhum combo cadastrado ainda. Monte um kit acima para aumentar o ticket médio!
          </p>
        ) : (
          <div className="space-y-2.5">
            {combos.map((cb) => {
              const pricing = computeComboUnitPricing(cb, productsById);
              const itemsDesc = cb.items
                .map((i) => `${i.qty}x ${productsById.get(i.productId)?.name || "Item"}`)
                .join(" + ");

              return (
                <div
                  key={cb.id}
                  className="p-3.5 rounded-2xl bg-slate-50 border border-slate-200/70 flex items-center justify-between gap-3"
                >
                  <div className="min-w-0">
                    <div className="flex items-center gap-2 flex-wrap">
                      <span className="font-extrabold text-sm text-slate-900">
                        {cb.name}
                      </span>
                      <span
                        className={`text-[10px] font-black px-2 py-0.5 rounded-full ${
                          cb.active
                            ? "bg-emerald-100 text-emerald-700"
                            : "bg-slate-200 text-slate-600"
                        }`}
                      >
                        {cb.active ? "Ativo" : "Pausado"}
                      </span>
                      {pricing.savings > 0 && (
                        <span className="text-[10px] font-black px-2 py-0.5 rounded-full bg-purple-100 text-purple-700">
                          -{formatBRL(pricing.savings)} ({pricing.savingsPercent}% off)
                        </span>
                      )}
                    </div>
                    <p className="text-xs text-slate-600 mt-1 truncate">{itemsDesc}</p>
                    {pricing.isCompleteInCatalog && (
                      <p className="text-[11px] font-bold text-slate-700 mt-0.5">
                        <span className="line-through text-slate-400 mr-1.5">
                          {formatBRL(pricing.originalPrice)}
                        </span>
                        <span className="text-emerald-700">
                          {formatBRL(pricing.comboPrice)}
                        </span>
                      </p>
                    )}
                  </div>

                  <div className="flex items-center gap-1.5 shrink-0">
                    <button
                      type="button"
                      disabled={saving}
                      onClick={() =>
                        callPromoApi(
                          { action: "toggle_combo", comboId: cb.id },
                          `Combo "${cb.name}" ${cb.active ? "pausado" : "ativado"}!`
                        )
                      }
                      title={cb.active ? "Pausar combo" : "Ativar combo"}
                      className={`p-2.5 rounded-xl transition ${
                        cb.active
                          ? "bg-emerald-100 text-emerald-700 hover:bg-emerald-200"
                          : "bg-slate-200 text-slate-600 hover:bg-slate-300"
                      }`}
                    >
                      <Power className="w-4 h-4" />
                    </button>
                    <button
                      type="button"
                      disabled={saving}
                      onClick={() =>
                        callPromoApi(
                          { action: "delete_combo", comboId: cb.id },
                          `Combo "${cb.name}" removido.`
                        )
                      }
                      title="Excluir combo"
                      className="p-2.5 rounded-xl text-rose-500 hover:bg-rose-50 transition"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}
