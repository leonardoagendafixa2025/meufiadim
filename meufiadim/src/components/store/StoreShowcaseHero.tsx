"use client";

import { useState, useEffect, useMemo } from "react";
import { motion, AnimatePresence } from "framer-motion";
import {
  Clock,
  Bike,
  Store as StoreIcon,
  Plus,
  ChevronLeft,
  ChevronRight,
  Sparkles,
  Package,
} from "lucide-react";
import { formatBRL } from "@/lib/whatsapp";
import { getProductPalette, getProductWatermark } from "@/lib/store-palette";

export interface ShowcaseProduct {
  id: string;
  name: string;
  description: string;
  price: number;
  category: string;
  stock: number;
  image_url?: string;
}

interface StoreShowcaseHeroProps {
  storeName: string;
  storeLogoUrl?: string | null;
  initials: string;
  brandColor: string;
  isDark: boolean;
  isOpen: boolean;
  deliveryTime: string;
  minOrder: number;
  startingDeliveryFee: number | null;
  deliveryType: "entrega" | "retirada";
  onChangeDeliveryType: (type: "entrega" | "retirada") => void;
  onOpenFreightModal: () => void;
  featuredProducts: ShowcaseProduct[];
  allProducts: ShowcaseProduct[];
  onAddToCart: (product: ShowcaseProduct) => void;
  onInspectProduct: (product: ShowcaseProduct) => void;
}

export function StoreShowcaseHero({
  storeName,
  storeLogoUrl,
  initials,
  brandColor,
  isDark,
  isOpen,
  deliveryTime,
  minOrder,
  startingDeliveryFee,
  deliveryType,
  onChangeDeliveryType,
  onOpenFreightModal,
  featuredProducts,
  allProducts,
  onAddToCart,
  onInspectProduct,
}: StoreShowcaseHeroProps) {
  const showcaseList = useMemo(() => {
    const source = featuredProducts.length > 0 ? featuredProducts : allProducts;
    const withImages = source.filter((p) => Boolean(p.image_url));
    return (withImages.length > 0 ? withImages : source).slice(0, 6);
  }, [featuredProducts, allProducts]);

  const [activeIndex, setActiveIndex] = useState(0);
  const [isPaused, setIsPaused] = useState(false);

  useEffect(() => {
    if (activeIndex >= showcaseList.length) {
      setActiveIndex(0);
    }
  }, [showcaseList.length, activeIndex]);

  useEffect(() => {
    if (showcaseList.length <= 1 || isPaused) return;
    const timer = setInterval(() => {
      setActiveIndex((prev) => (prev + 1) % showcaseList.length);
    }, 5500);
    return () => clearInterval(timer);
  }, [showcaseList.length, isPaused]);

  const activeProduct = showcaseList[activeIndex] || null;
  const palette = getProductPalette(
    activeProduct?.name || storeName,
    activeProduct?.category,
    activeIndex
  );
  const watermark = activeProduct
    ? getProductWatermark(activeProduct.name, activeProduct.category)
    : getProductWatermark(storeName);

  const goPrev = () => {
    if (showcaseList.length <= 1) return;
    setActiveIndex((prev) => (prev - 1 + showcaseList.length) % showcaseList.length);
  };
  const goNext = () => {
    if (showcaseList.length <= 1) return;
    setActiveIndex((prev) => (prev + 1) % showcaseList.length);
  };

  return (
    <section
      className="relative max-w-6xl mx-auto px-3 sm:px-6 pt-3 sm:pt-5"
      onMouseEnter={() => setIsPaused(true)}
      onMouseLeave={() => setIsPaused(false)}
    >
      <div
        className="relative overflow-hidden rounded-[32px] sm:rounded-[40px] text-white shadow-2xl shadow-black/20 ring-1 ring-white/15 transition-all duration-700"
        style={{
          background: isDark ? palette.heroBgDark : palette.heroBgLight,
        }}
      >
        {/* Luz ambiente radial sincronizada com o produto ativo */}
        <div
          className="pointer-events-none absolute -top-24 -right-24 w-[420px] h-[420px] rounded-full blur-3xl opacity-70 transition-all duration-700"
          style={{ background: palette.heroGlow }}
        />
        <div
          className="pointer-events-none absolute -bottom-28 -left-24 w-[360px] h-[360px] rounded-full blur-3xl opacity-45 transition-all duration-700"
          style={{ background: palette.heroGlow }}
        />

        {/* Palavra gigante semitransparente atrás do produto (efeito editorial do vídeo) */}
        <div className="pointer-events-none absolute inset-x-0 top-1/2 -translate-y-1/2 flex justify-center overflow-hidden select-none z-0">
          <AnimatePresence mode="wait">
            <motion.span
              key={`wm-${activeProduct?.id || storeName}`}
              initial={{ opacity: 0, scale: 0.94, y: 12 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 1.04, y: -10 }}
              transition={{ duration: 0.45, ease: "easeOut" }}
              className="font-display font-black uppercase leading-none tracking-[-0.04em] whitespace-nowrap text-[clamp(5.5rem,18vw,14rem)]"
              style={{ color: palette.watermarkColor }}
            >
              {watermark}
            </motion.span>
          </AnimatePresence>
        </div>

        {/* Conteúdo Principal do Hero */}
        <div className="relative z-10 px-5 sm:px-8 lg:px-12 pt-5 pb-6 sm:pt-7 sm:pb-8">
          {/* Topo: Identidade da Loja + Status Aberto/Fechado */}
          <div className="flex flex-wrap items-center justify-between gap-3 pb-5 border-b border-white/15">
            <div className="flex items-center gap-3 min-w-0">
              <div
                style={{ borderColor: "rgba(255,255,255,0.45)" }}
                className="w-12 h-12 sm:w-14 sm:h-14 rounded-2xl bg-white shadow-lg border-2 flex items-center justify-center overflow-hidden shrink-0"
              >
                {storeLogoUrl ? (
                  <img
                    src={storeLogoUrl}
                    alt={storeName}
                    className="w-full h-full object-cover"
                  />
                ) : (
                  <span
                    style={{ color: brandColor }}
                    className="font-display font-black text-xl tracking-tight"
                  >
                    {initials}
                  </span>
                )}
              </div>
              <div className="min-w-0">
                <h1 className="font-display font-black text-2xl sm:text-3xl uppercase tracking-tight leading-none truncate">
                  {storeName}
                </h1>
                <div className="flex flex-wrap items-center gap-2 mt-1.5 text-[11px] font-semibold text-white/85">
                  <span className="inline-flex items-center gap-1">
                    <Clock className="w-3 h-3" />
                    {deliveryTime}
                  </span>
                  <span className="text-white/40">•</span>
                  <button
                    type="button"
                    onClick={onOpenFreightModal}
                    className="inline-flex items-center gap-1 underline decoration-white/40 underline-offset-2 hover:text-white transition"
                  >
                    <Bike className="w-3 h-3" />
                    {startingDeliveryFee !== null
                      ? `Frete desde ${formatBRL(startingDeliveryFee)}`
                      : "Calcular frete"}
                  </button>
                  {minOrder > 0 && (
                    <>
                      <span className="text-white/40 hidden sm:inline">•</span>
                      <span className="hidden sm:inline">
                        Mín {formatBRL(minOrder)}
                      </span>
                    </>
                  )}
                </div>
              </div>
            </div>

            <div className="flex items-center gap-2">
              {isOpen ? (
                <span className="inline-flex items-center gap-1.5 text-[10px] sm:text-[11px] font-black uppercase tracking-widest text-emerald-950 bg-[#DDF550] px-3 py-1.5 rounded-full shadow-sm">
                  <span className="w-2 h-2 rounded-full bg-emerald-700 animate-pulse" />
                  Aberto Agora
                </span>
              ) : (
                <span className="inline-flex items-center gap-1.5 text-[10px] sm:text-[11px] font-black uppercase tracking-widest text-rose-100 bg-rose-600/80 border border-rose-300/30 px-3 py-1.5 rounded-full">
                  <span className="w-2 h-2 rounded-full bg-rose-200" />
                  Fechado
                </span>
              )}
            </div>
          </div>

          {/* Grid central: Texto à esquerda | Produto Flutuante à direita */}
          {activeProduct ? (
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 lg:gap-8 items-center py-6 sm:py-8">
              {/* Lado Esquerdo: Título Editorial, Descrição, Preço e CTAs */}
              <div className="lg:col-span-6 order-2 lg:order-1 text-center lg:text-left">
                <AnimatePresence mode="wait">
                  <motion.div
                    key={`copy-${activeProduct.id}`}
                    initial={{ opacity: 0, y: 16 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, y: -12 }}
                    transition={{ duration: 0.35, ease: "easeOut" }}
                    className="space-y-3 sm:space-y-4"
                  >
                    <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-white/15 backdrop-blur-md border border-white/20 text-[10px] sm:text-[11px] font-black uppercase tracking-widest">
                      <Sparkles className="w-3 h-3 text-[#DDF550]" />
                      <span>{activeProduct.category || "Destaque da Loja"}</span>
                    </div>

                    <h2 className="font-editorial italic font-semibold text-4xl sm:text-5xl lg:text-6xl leading-[0.98] tracking-tight drop-shadow-sm">
                      {activeProduct.name}
                    </h2>

                    {activeProduct.description && (
                      <p className="text-sm sm:text-base text-white/85 font-medium max-w-md mx-auto lg:mx-0 line-clamp-2 leading-relaxed">
                        {activeProduct.description}
                      </p>
                    )}

                    {/* Preço de alto impacto */}
                    <div className="flex items-baseline justify-center lg:justify-start gap-2 pt-1">
                      <span className="text-[11px] font-bold uppercase tracking-widest text-white/70">
                        por
                      </span>
                      <span className="font-display font-black text-5xl sm:text-6xl tracking-tight leading-none">
                        {formatBRL(activeProduct.price)}
                      </span>
                    </div>

                    {/* Botões de Ação */}
                    <div className="flex flex-wrap items-center justify-center lg:justify-start gap-3 pt-2">
                      <button
                        type="button"
                        onClick={() => onAddToCart(activeProduct)}
                        disabled={activeProduct.stock <= 0}
                        style={{
                          backgroundColor:
                            activeProduct.stock <= 0 ? "rgba(255,255,255,0.25)" : palette.ctaBg,
                          color: activeProduct.stock <= 0 ? "#ffffff" : palette.ctaText,
                        }}
                        className="inline-flex items-center justify-center gap-2 px-6 py-3.5 rounded-full font-black text-xs sm:text-sm uppercase tracking-wider shadow-xl shadow-black/20 hover:scale-[1.03] active:scale-[0.97] transition-all disabled:cursor-not-allowed min-h-[46px]"
                      >
                        <Plus className="w-4 h-4 stroke-[3]" />
                        <span>
                          {activeProduct.stock <= 0 ? "Esgotado" : "Adicionar à sacola"}
                        </span>
                      </button>

                      <button
                        type="button"
                        onClick={() => onInspectProduct(activeProduct)}
                        className="inline-flex items-center justify-center gap-2 px-5 py-3.5 rounded-full bg-white/15 hover:bg-white/25 backdrop-blur-md border border-white/25 text-white font-extrabold text-xs sm:text-sm transition-all active:scale-[0.97] min-h-[46px]"
                      >
                        <span>Ver detalhes</span>
                      </button>
                    </div>
                  </motion.div>
                </AnimatePresence>
              </div>

              {/* Lado Direito: Produto em Destaque */}
              <div className="lg:col-span-6 order-1 lg:order-2 flex items-center justify-center relative">
                <div className="relative w-56 h-56 sm:w-72 sm:h-72 lg:w-80 lg:h-80 flex items-center justify-center">
                  {/* Halo luminoso atrás da imagem */}
                  <div
                    className="absolute inset-4 rounded-full blur-2xl opacity-55"
                    style={{ background: palette.heroGlow }}
                  />

                  <AnimatePresence mode="wait">
                    <motion.button
                      key={`img-${activeProduct.id}`}
                      type="button"
                      onClick={() => onInspectProduct(activeProduct)}
                      initial={{ opacity: 0, scale: 0.86, rotate: -4, y: 18 }}
                      animate={{ opacity: 1, scale: 1, rotate: 0, y: 0 }}
                      exit={{ opacity: 0, scale: 0.9, rotate: 4, y: -14 }}
                      transition={{ type: "spring", stiffness: 260, damping: 24 }}
                      className="relative z-10 w-full h-full rounded-[32px] overflow-hidden shadow-2xl shadow-black/35 ring-2 ring-white/30 bg-white/10 backdrop-blur-sm group cursor-pointer"
                    >
                      {activeProduct.image_url ? (
                        <img
                          src={activeProduct.image_url}
                          alt={activeProduct.name}
                          className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
                        />
                      ) : (
                        <div className="w-full h-full flex flex-col items-center justify-center p-6 text-center bg-white/10">
                          <Package className="w-16 h-16 text-white/80 stroke-[1.5] mb-2" />
                          <span className="font-display font-black text-2xl uppercase text-white/90">
                            {activeProduct.name}
                          </span>
                        </div>
                      )}
                    </motion.button>
                  </AnimatePresence>
                </div>
              </div>
            </div>
          ) : (
            <div className="py-10 text-center">
              <p className="font-editorial italic text-3xl sm:text-4xl">
                Bem-vindo à {storeName}
              </p>
              <p className="text-sm text-white/80 mt-2">
                Explore nosso cardápio completo logo abaixo.
              </p>
            </div>
          )}

          {/* Barra Inferior do Hero: Seletor Circular de Produtos + Entrega/Retirada */}
          <div className="flex flex-col sm:flex-row items-center justify-between gap-4 pt-5 border-t border-white/15">
            {/* Seletor Circular de Destaques (estilo vídeo) */}
            {showcaseList.length > 1 ? (
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={goPrev}
                  aria-label="Produto anterior"
                  className="w-9 h-9 rounded-full bg-white/15 hover:bg-white/25 border border-white/20 flex items-center justify-center transition active:scale-90 shrink-0"
                >
                  <ChevronLeft className="w-4 h-4" />
                </button>

                <div className="flex items-center gap-2 overflow-x-auto scrollbar-none py-1 px-0.5">
                  {showcaseList.map((item, idx) => {
                    const isSelected = idx === activeIndex;
                    return (
                      <button
                        key={`thumb-${item.id}`}
                        type="button"
                        onClick={() => setActiveIndex(idx)}
                        title={item.name}
                        aria-label={`Ver ${item.name}`}
                        className={`relative w-11 h-11 sm:w-12 sm:h-12 rounded-full overflow-hidden shrink-0 transition-all duration-300 ${
                          isSelected
                            ? "ring-2 ring-white scale-110 shadow-lg"
                            : "opacity-65 hover:opacity-100 ring-1 ring-white/25"
                        }`}
                      >
                        {item.image_url ? (
                          <img
                            src={item.image_url}
                            alt={item.name}
                            className="w-full h-full object-cover"
                          />
                        ) : (
                          <span className="w-full h-full bg-white/20 flex items-center justify-center font-display font-black text-xs">
                            {item.name.slice(0, 2).toUpperCase()}
                          </span>
                        )}
                      </button>
                    );
                  })}
                </div>

                <button
                  type="button"
                  onClick={goNext}
                  aria-label="Próximo produto"
                  className="w-9 h-9 rounded-full bg-white/15 hover:bg-white/25 border border-white/20 flex items-center justify-center transition active:scale-90 shrink-0"
                >
                  <ChevronRight className="w-4 h-4" />
                </button>
              </div>
            ) : (
              <div />
            )}

            {/* Switcher Segmentado: Entrega x Retirada */}
            <div className="w-full sm:w-auto bg-black/25 backdrop-blur-md p-1 rounded-full flex gap-1 border border-white/15">
              <button
                type="button"
                onClick={() => onChangeDeliveryType("entrega")}
                className={`flex-1 sm:flex-initial px-4 py-2 rounded-full text-[11px] font-black uppercase tracking-wider flex items-center justify-center gap-1.5 transition-all ${
                  deliveryType === "entrega"
                    ? "bg-white text-slate-950 shadow-sm"
                    : "text-white/80 hover:text-white"
                }`}
              >
                <Bike className="w-3.5 h-3.5 stroke-[2.2]" />
                <span>Entrega</span>
              </button>
              <button
                type="button"
                onClick={() => onChangeDeliveryType("retirada")}
                className={`flex-1 sm:flex-initial px-4 py-2 rounded-full text-[11px] font-black uppercase tracking-wider flex items-center justify-center gap-1.5 transition-all ${
                  deliveryType === "retirada"
                    ? "bg-white text-slate-950 shadow-sm"
                    : "text-white/80 hover:text-white"
                }`}
              >
                <StoreIcon className="w-3.5 h-3.5 stroke-[2.2]" />
                <span>Retirada</span>
              </button>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
