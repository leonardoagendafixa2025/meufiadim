"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { Tag, ArrowRight } from "lucide-react";
import { formatBRL } from "@/lib/whatsapp";
import { EDITORIAL_PALETTES } from "@/lib/store-palette";

interface PublicOffer {
  id: string;
  code: string;
  discountLabel: string;
  minOrder: number;
  storeSlug: string;
  storeName: string;
  primaryColor: string;
}

export function NearbyOffersStrip({ isDark = false }: { isDark?: boolean }) {
  const [offers, setOffers] = useState<PublicOffer[]>([]);

  useEffect(() => {
    fetch("/api/stores/offers")
      .then((res) => res.json())
      .then((data) => {
        if (data?.ok && Array.isArray(data.offers)) {
          setOffers(data.offers);
        }
      })
      .catch(() => {});
  }, []);

  if (offers.length === 0) return null;

  return (
    <section className="space-y-4">
      <div className="flex flex-wrap items-end justify-between gap-2">
        <div>
          <span className="inline-flex items-center gap-1.5 text-[10px] font-black uppercase tracking-widest text-amber-600 dark:text-amber-400 mb-1">
            <Tag className="w-3.5 h-3.5" />
            Cupons Ativos
          </span>
          <h3 className="leading-[0.95] text-slate-900 dark:text-white">
            <span className="font-display font-black uppercase text-3xl sm:text-4xl tracking-tight">
              OFERTAS{" "}
            </span>
            <span className="font-editorial italic font-medium text-2xl sm:text-3xl text-slate-600 dark:text-slate-300">
              perto de você.
            </span>
          </h3>
        </div>
        <span className="text-xs font-extrabold uppercase tracking-wider text-slate-400">
          {offers.length} cupom{offers.length === 1 ? "" : "ns"} ativo{offers.length === 1 ? "" : "s"}
        </span>
      </div>

      <div className="flex gap-3.5 overflow-x-auto scrollbar-none pb-2 -mx-4 px-4 sm:mx-0 sm:px-0 snap-x">
        {offers.map((offer, idx) => {
          const palette = EDITORIAL_PALETTES[idx % EDITORIAL_PALETTES.length];
          return (
            <Link
              key={offer.id}
              href={`/${offer.storeSlug}?coupon=${encodeURIComponent(offer.code)}`}
              style={{
                background: isDark ? palette.cardBgDark : palette.cardBgLight,
              }}
              className="snap-start shrink-0 w-64 sm:w-72 relative overflow-hidden rounded-[26px] p-5 text-white shadow-lg shadow-black/10 hover:shadow-xl hover:-translate-y-1 transition-all flex flex-col justify-between gap-4 active:scale-[0.99] group"
            >
              {/* Watermark sutil */}
              <span
                className="pointer-events-none select-none absolute -bottom-3 -right-2 font-display font-black uppercase text-6xl tracking-tight leading-none"
                style={{ color: palette.watermarkColor }}
              >
                OFF
              </span>

              <div className="relative z-10 flex items-center justify-between gap-2">
                <span
                  style={{ backgroundColor: palette.ctaBg, color: palette.ctaText }}
                  className="inline-flex items-center px-3 py-1 rounded-full text-xs font-black uppercase tracking-wider shadow-sm"
                >
                  {offer.discountLabel}
                </span>
                <span className="font-mono text-[11px] font-black text-white bg-black/25 backdrop-blur-sm px-2.5 py-1 rounded-lg border border-white/15">
                  {offer.code}
                </span>
              </div>

              <div className="relative z-10">
                <p className="font-editorial italic font-semibold text-xl leading-tight truncate">
                  {offer.storeName}
                </p>
                <p className="text-[11px] text-white/80 font-semibold mt-0.5">
                  {offer.minOrder > 0
                    ? `Pedido mínimo: ${formatBRL(offer.minOrder)}`
                    : "Sem valor mínimo"}
                </p>
              </div>

              <span className="relative z-10 inline-flex items-center gap-1.5 text-xs font-black uppercase tracking-wider text-white/95 group-hover:translate-x-0.5 transition-transform">
                Usar cupom <ArrowRight className="w-3.5 h-3.5" />
              </span>
            </Link>
          );
        })}
      </div>
    </section>
  );
}
