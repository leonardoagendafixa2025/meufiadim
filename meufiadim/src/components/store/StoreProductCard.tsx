"use client";

import { Plus, Package } from "lucide-react";
import { formatBRL } from "@/lib/whatsapp";
import { getProductPalette } from "@/lib/store-palette";
import type { ShowcaseProduct } from "./StoreShowcaseHero";

interface StoreProductCardProps {
  product: ShowcaseProduct;
  index: number;
  brandColor: string;
  isDark: boolean;
  onInspect: (product: ShowcaseProduct) => void;
  onAdd: (product: ShowcaseProduct) => void;
}

export function StoreProductCard({
  product,
  index,
  brandColor,
  isDark,
  onInspect,
  onAdd,
}: StoreProductCardProps) {
  const outOfStock = product.stock <= 0;
  const palette = getProductPalette(product.name, product.category, index);

  return (
    <div
      onClick={() => onInspect(product)}
      className="group bg-white dark:bg-slate-900 rounded-[26px] p-2.5 sm:p-3 border border-slate-200/75 dark:border-slate-800 shadow-sm shadow-slate-200/50 dark:shadow-none hover:shadow-xl hover:shadow-slate-300/40 dark:hover:shadow-black/40 hover:-translate-y-1 transition-all duration-200 flex flex-col cursor-pointer relative overflow-hidden"
    >
      {/* Imagem grande e impactante com fundo suave harmonizado */}
      <div
        className="relative aspect-[4/3] w-full rounded-[20px] overflow-hidden mb-3 flex items-center justify-center"
        style={{
          background: product.image_url
            ? isDark
              ? "#0F172A"
              : "#F1F5F9"
            : isDark
              ? palette.cardBgDark
              : palette.cardBgLight,
        }}
      >
        {product.image_url ? (
          <img
            src={product.image_url}
            alt={product.name}
            className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
          />
        ) : (
          <div className="p-3 text-center flex flex-col items-center justify-center text-white">
            <Package className="w-8 h-8 opacity-75 stroke-[1.5] mb-1" />
            <span className="font-display font-black uppercase text-lg leading-none line-clamp-2 opacity-90">
              {product.name}
            </span>
          </div>
        )}

        {outOfStock && (
          <div className="absolute inset-0 bg-slate-950/70 backdrop-blur-xs flex items-center justify-center">
            <span className="bg-white text-slate-900 text-[10px] font-black uppercase tracking-wider px-2.5 py-1 rounded-full shadow">
              Esgotado
            </span>
          </div>
        )}

        {/* Botão circular '+' flutuando sobre a foto */}
        <button
          type="button"
          onClick={(e) => {
            e.stopPropagation();
            if (!outOfStock) onAdd(product);
          }}
          disabled={outOfStock}
          style={{
            backgroundColor: outOfStock ? "#CBD5E1" : brandColor,
          }}
          className="absolute bottom-2.5 right-2.5 w-9 h-9 rounded-full text-white flex items-center justify-center shadow-lg shadow-black/25 hover:scale-110 active:scale-90 transition-transform disabled:cursor-not-allowed ring-2 ring-white/80 dark:ring-slate-900/80"
          aria-label={`Adicionar ${product.name}`}
        >
          <Plus className="w-4 h-4 stroke-[2.75]" />
        </button>
      </div>

      {/* Textos e Preço Display */}
      <div className="px-1 flex-1 flex flex-col justify-between gap-2">
        <div>
          <h3 className="font-extrabold text-xs sm:text-sm text-slate-900 dark:text-white line-clamp-2 leading-snug group-hover:text-emerald-600 dark:group-hover:text-emerald-400 transition-colors">
            {product.name}
          </h3>
          {product.description && (
            <p className="text-[11px] text-slate-500 dark:text-slate-400 line-clamp-1 mt-0.5 font-medium">
              {product.description}
            </p>
          )}
        </div>

        <div className="flex items-baseline justify-between pt-1">
          <span className="font-display font-black text-xl sm:text-2xl text-slate-900 dark:text-white tracking-tight leading-none">
            {formatBRL(product.price)}
          </span>
          <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400 hidden sm:inline">
            Ver
          </span>
        </div>
      </div>
    </div>
  );
}
