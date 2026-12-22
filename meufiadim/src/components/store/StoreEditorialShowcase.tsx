"use client";

import { Plus, Flame, Package } from "lucide-react";
import { formatBRL } from "@/lib/whatsapp";
import { getProductPalette, getProductWatermark } from "@/lib/store-palette";
import type { ShowcaseProduct } from "./StoreShowcaseHero";

interface StoreEditorialShowcaseProps {
  products: ShowcaseProduct[];
  isDark: boolean;
  onInspectProduct: (product: ShowcaseProduct) => void;
  onAddToCart: (product: ShowcaseProduct) => void;
}

export function StoreEditorialShowcase({
  products,
  isDark,
  onInspectProduct,
  onAddToCart,
}: StoreEditorialShowcaseProps) {
  if (products.length === 0) return null;

  return (
    <section className="max-w-6xl mx-auto px-4 sm:px-6 mt-10 sm:mt-12">
      {/* Cabeçalho editorial inspirado em "SIX SIPS. Zero regrets." */}
      <div className="flex flex-wrap items-end justify-between gap-3 mb-5">
        <div>
          <span className="inline-flex items-center gap-1.5 text-[10px] font-black uppercase tracking-widest text-amber-600 dark:text-amber-400 mb-1.5">
            <Flame className="w-3.5 h-3.5 fill-amber-500 text-amber-500" />
            Em Alta na Vitrine
          </span>
          <h2 className="leading-[0.95] text-slate-900 dark:text-white">
            <span className="font-display font-black uppercase text-3xl sm:text-5xl tracking-tight block">
              {products.length} {products.length === 1 ? "ESCOLHA." : "ESCOLHAS."}
            </span>
            <span className="font-editorial italic font-medium text-2xl sm:text-3xl text-slate-600 dark:text-slate-300">
              direto do balcão pra você.
            </span>
          </h2>
        </div>

        <span className="text-xs font-extrabold uppercase tracking-wider text-slate-400">
          Toque para ver detalhes
        </span>
      </div>

      {/* Carrossel horizontal no mobile, grid editorial no desktop */}
      <div className="flex lg:grid lg:grid-cols-4 gap-4 overflow-x-auto lg:overflow-visible pb-3 -mx-4 px-4 lg:mx-0 lg:px-0 scrollbar-none snap-x">
        {products.map((p, idx) => {
          const palette = getProductPalette(p.name, p.category, idx);
          const watermark = getProductWatermark(p.name, p.category);
          const outOfStock = p.stock <= 0;

          return (
            <div
              key={`editorial-${p.id}`}
              onClick={() => onInspectProduct(p)}
              style={{
                background: isDark ? palette.cardBgDark : palette.cardBgLight,
              }}
              className="snap-start min-w-[235px] sm:min-w-[260px] lg:min-w-0 relative overflow-hidden rounded-[28px] p-4 sm:p-5 text-white shadow-xl shadow-black/10 hover:shadow-2xl hover:-translate-y-1.5 transition-all duration-300 cursor-pointer group flex flex-col justify-between min-h-[310px] sm:min-h-[340px]"
            >
              {/* Palavra gigante semitransparente de fundo */}
              <span
                className="pointer-events-none select-none absolute top-1/3 left-1/2 -translate-x-1/2 -translate-y-1/2 font-display font-black uppercase text-6xl sm:text-7xl tracking-tight whitespace-nowrap"
                style={{ color: palette.watermarkColor }}
              >
                {watermark}
              </span>

              {/* Área da imagem flutuante */}
              <div className="relative z-10 flex-1 flex items-center justify-center py-3">
                <div className="w-36 h-36 sm:w-44 sm:h-44 rounded-3xl overflow-hidden shadow-2xl shadow-black/25 ring-2 ring-white/25 bg-white/10">
                  {p.image_url ? (
                    <img
                      src={p.image_url}
                      alt={p.name}
                      className="w-full h-full object-cover group-hover:scale-110 transition-transform duration-500"
                    />
                  ) : (
                    <div className="w-full h-full flex flex-col items-center justify-center p-3 text-center">
                      <Package className="w-10 h-10 text-white/75 stroke-[1.5]" />
                    </div>
                  )}
                </div>
              </div>

              {/* Informações inferiores + Botão circular '+' de alto contraste */}
              <div className="relative z-10 pt-2">
                <span className="text-[10px] font-black uppercase tracking-widest text-white/75 block mb-0.5">
                  {p.category || "Destaque"}
                </span>
                <h3 className="font-editorial italic font-semibold text-xl sm:text-2xl leading-tight line-clamp-1">
                  {p.name}
                </h3>

                <div className="flex items-center justify-between gap-2 mt-3">
                  <span className="font-display font-black text-2xl sm:text-3xl tracking-tight leading-none">
                    {formatBRL(p.price)}
                  </span>

                  <button
                    type="button"
                    disabled={outOfStock}
                    onClick={(e) => {
                      e.stopPropagation();
                      if (!outOfStock) onAddToCart(p);
                    }}
                    style={{
                      backgroundColor: outOfStock ? "rgba(255,255,255,0.25)" : palette.ctaBg,
                      color: outOfStock ? "#ffffff" : palette.ctaText,
                    }}
                    aria-label={`Adicionar ${p.name}`}
                    className="w-10 h-10 rounded-full flex items-center justify-center shadow-lg shadow-black/20 hover:scale-110 active:scale-90 transition-transform disabled:cursor-not-allowed shrink-0"
                  >
                    <Plus className="w-5 h-5 stroke-[2.75]" />
                  </button>
                </div>
              </div>
            </div>
          );
        })}
      </div>
    </section>
  );
}
