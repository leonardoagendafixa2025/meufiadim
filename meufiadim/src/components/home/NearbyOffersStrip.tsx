"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { Tag, ArrowRight } from "lucide-react";
import { formatBRL } from "@/lib/whatsapp";

interface PublicOffer {
  id: string;
  code: string;
  discountLabel: string;
  minOrder: number;
  storeSlug: string;
  storeName: string;
  primaryColor: string;
}

export function NearbyOffersStrip() {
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
    <section className="space-y-3">
      <div className="flex items-center justify-between">
        <h3 className="text-base sm:text-lg font-extrabold text-slate-900 flex items-center gap-2">
          <Tag className="w-5 h-5 text-[#059669]" />
          Ofertas perto de você
        </h3>
        <span className="text-[11px] font-bold text-slate-400">
          {offers.length} cupom{offers.length === 1 ? "" : "ns"} ativo{offers.length === 1 ? "" : "s"}
        </span>
      </div>

      <div className="flex gap-3 overflow-x-auto no-scrollbar pb-1">
        {offers.map((offer) => (
          <Link
            key={offer.id}
            href={`/${offer.storeSlug}?coupon=${encodeURIComponent(offer.code)}`}
            className="shrink-0 w-64 bg-white hover:bg-emerald-50/40 rounded-2xl p-4 border border-slate-200/80 hover:border-emerald-300 shadow-xs hover:shadow-md transition flex flex-col justify-between gap-2 active:scale-[0.99]"
          >
            <div className="flex items-center justify-between gap-2">
              <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-emerald-50 text-[#059669] border border-emerald-200 text-xs font-black">
                {offer.discountLabel}
              </span>
              <span className="font-mono text-[11px] font-black text-slate-700 bg-slate-100 px-2 py-0.5 rounded-lg">
                {offer.code}
              </span>
            </div>

            <div>
              <p className="font-extrabold text-sm text-slate-900 truncate">
                {offer.storeName}
              </p>
              <p className="text-[11px] text-slate-500 font-medium">
                {offer.minOrder > 0
                  ? `Pedido mínimo: ${formatBRL(offer.minOrder)}`
                  : "Sem valor mínimo"}
              </p>
            </div>

            <span className="inline-flex items-center gap-1 text-[11px] font-extrabold text-[#059669]">
              Usar cupom <ArrowRight className="w-3 h-3" />
            </span>
          </Link>
        ))}
      </div>
    </section>
  );
}
