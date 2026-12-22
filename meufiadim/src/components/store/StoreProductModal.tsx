"use client";

import { motion, AnimatePresence } from "framer-motion";
import { X, Plus, Minus, Package, Sparkles } from "lucide-react";
import { formatBRL } from "@/lib/whatsapp";
import { getProductPalette, getProductWatermark } from "@/lib/store-palette";
import type { ShowcaseProduct } from "./StoreShowcaseHero";

interface StoreProductModalProps {
  product: ShowcaseProduct | null;
  qty: number;
  isDark: boolean;
  onChangeQty: (updater: (prev: number) => number) => void;
  onClose: () => void;
  onAdd: (product: ShowcaseProduct, qty: number) => void;
}

export function StoreProductModal({
  product,
  qty,
  isDark,
  onChangeQty,
  onClose,
  onAdd,
}: StoreProductModalProps) {
  const palette = product ? getProductPalette(product.name, product.category) : null;
  const watermark = product ? getProductWatermark(product.name, product.category) : "";
  const outOfStock = product ? product.stock <= 0 : false;

  return (
    <AnimatePresence>
      {product && palette && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.18 }}
          onClick={onClose}
          className="fixed inset-0 z-50 bg-black/70 backdrop-blur-sm flex items-end sm:items-center justify-center p-0 sm:p-4"
        >
          <motion.div
            initial={{ opacity: 0, y: 40, scale: 0.97 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 30, scale: 0.97 }}
            transition={{ type: "spring", stiffness: 320, damping: 30 }}
            onClick={(e) => e.stopPropagation()}
            className="w-full sm:max-w-md rounded-t-[34px] sm:rounded-[34px] overflow-hidden shadow-2xl border border-white/15 flex flex-col max-h-[92vh] bg-white dark:bg-slate-950"
          >
            {/* Topo Imersivo com cor dinâmica e watermark */}
            <div
              className="relative px-6 pt-6 pb-8 flex flex-col items-center justify-center overflow-hidden"
              style={{
                background: isDark ? palette.heroBgDark : palette.heroBgLight,
              }}
            >
              {/* Watermark atrás da foto */}
              <span
                className="pointer-events-none select-none absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 font-display font-black uppercase text-7xl sm:text-8xl tracking-tight whitespace-nowrap"
                style={{ color: palette.watermarkColor }}
              >
                {watermark}
              </span>

              <button
                type="button"
                onClick={onClose}
                aria-label="Fechar detalhes"
                className="absolute top-4 right-4 z-20 w-9 h-9 rounded-full bg-black/30 hover:bg-black/50 backdrop-blur-md text-white flex items-center justify-center transition active:scale-90"
              >
                <X className="w-4 h-4" />
              </button>

              <div className="relative z-10 w-44 h-44 sm:w-52 sm:h-52 rounded-[28px] overflow-hidden shadow-2xl shadow-black/35 ring-2 ring-white/30 bg-white/10">
                {product.image_url ? (
                  <img
                    src={product.image_url}
                    alt={product.name}
                    className="w-full h-full object-cover"
                  />
                ) : (
                  <div className="w-full h-full flex flex-col items-center justify-center text-white p-4">
                    <Package className="w-14 h-14 stroke-[1.5] opacity-80 mb-2" />
                  </div>
                )}
              </div>
            </div>

            {/* Corpo estilo "MAKE IT YOURS" */}
            <div className="p-5 sm:p-6 flex-1 overflow-y-auto space-y-4">
              <div>
                <span className="inline-flex items-center gap-1 text-[10px] font-black uppercase tracking-widest text-slate-400">
                  <Sparkles className="w-3 h-3 text-amber-500" />
                  {product.category || "Destaque"}
                </span>
                <h3 className="font-editorial italic font-semibold text-2xl sm:text-3xl text-slate-900 dark:text-white leading-tight mt-0.5">
                  {product.name}
                </h3>
                <div className="flex items-baseline gap-2 mt-1.5">
                  <span className="text-[11px] font-bold uppercase tracking-wider text-slate-400">
                    unidade
                  </span>
                  <span className="font-display font-black text-3xl text-slate-900 dark:text-white tracking-tight leading-none">
                    {formatBRL(product.price)}
                  </span>
                </div>
              </div>

              {product.description && (
                <p className="text-sm text-slate-600 dark:text-slate-300 leading-relaxed font-medium bg-slate-50 dark:bg-slate-900 p-3.5 rounded-2xl border border-slate-100 dark:border-slate-800">
                  {product.description}
                </p>
              )}

              {/* Controle de Quantidade */}
              <div className="flex items-center justify-between pt-1">
                <div>
                  <span className="font-display font-black text-sm uppercase tracking-wider text-slate-900 dark:text-white block">
                    Quantidade
                  </span>
                  {product.stock > 0 && product.stock <= 10 && (
                    <span className="text-[11px] font-semibold text-amber-600 dark:text-amber-400">
                      Restam {product.stock} em estoque
                    </span>
                  )}
                </div>

                <div className="flex items-center bg-slate-100 dark:bg-slate-900 rounded-full p-1 gap-2 border border-slate-200/70 dark:border-slate-800">
                  <button
                    type="button"
                    onClick={() => onChangeQty((q) => Math.max(1, q - 1))}
                    className="w-9 h-9 rounded-full bg-white dark:bg-slate-800 flex items-center justify-center text-slate-700 dark:text-slate-200 active:scale-90 shadow-xs transition"
                    aria-label="Diminuir quantidade"
                  >
                    <Minus className="w-4 h-4" />
                  </button>
                  <span className="font-display font-black text-xl w-7 text-center text-slate-900 dark:text-white">
                    {qty}
                  </span>
                  <button
                    type="button"
                    onClick={() =>
                      onChangeQty((q) => Math.min(product.stock || 99, q + 1))
                    }
                    className="w-9 h-9 rounded-full bg-white dark:bg-slate-800 flex items-center justify-center text-slate-700 dark:text-slate-200 active:scale-90 shadow-xs transition"
                    aria-label="Aumentar quantidade"
                  >
                    <Plus className="w-4 h-4" />
                  </button>
                </div>
              </div>
            </div>

            {/* Botão CTA Elétrico com preço recalculado em tempo real */}
            <div className="p-4 sm:p-5 border-t border-slate-100 dark:border-slate-800 bg-white dark:bg-slate-950">
              <button
                type="button"
                disabled={outOfStock}
                onClick={() => {
                  onAdd(product, qty);
                  onClose();
                }}
                style={{
                  backgroundColor: outOfStock ? "#CBD5E1" : palette.ctaBg,
                  color: outOfStock ? "#475569" : palette.ctaText,
                }}
                className="w-full py-4 rounded-full font-black text-sm uppercase tracking-wider flex items-center justify-center gap-2 shadow-xl shadow-black/15 hover:brightness-95 active:scale-[0.98] transition-all disabled:cursor-not-allowed min-h-[52px]"
              >
                <Plus className="w-5 h-5 stroke-[2.75]" />
                <span>
                  {outOfStock
                    ? "Produto Esgotado"
                    : `Adicionar • ${formatBRL(product.price * qty)}`}
                </span>
              </button>
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
