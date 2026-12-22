"use client";

import { MessageCircle, ArrowUp, Clock } from "lucide-react";
import { FOOTER_LETTER_COLORS } from "@/lib/store-palette";

interface StoreImpactFooterProps {
  storeName: string;
  whatsapp?: string | null;
  isOpen: boolean;
  deliveryTime: string;
}

export function StoreImpactFooter({
  storeName,
  whatsapp,
  isOpen,
  deliveryTime,
}: StoreImpactFooterProps) {
  const cleanPhone = (whatsapp || "").replace(/\D/g, "");
  const whatsappUrl = cleanPhone
    ? `https://wa.me/${cleanPhone.startsWith("55") ? cleanPhone : `55${cleanPhone}`}`
    : null;

  const displayName = (storeName || "LOJA").trim().toUpperCase();
  const letters = displayName.split("");

  const scrollToTop = () => {
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  return (
    <footer className="mt-16 sm:mt-20 bg-[#0A0B0F] text-white overflow-hidden border-t border-white/10">
      <div className="max-w-6xl mx-auto px-5 sm:px-8 pt-12 sm:pt-16 pb-6">
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-8 pb-10 border-b border-white/10">
          <div className="space-y-3 max-w-md">
            <span className="inline-flex items-center gap-2 text-[10px] font-black uppercase tracking-widest text-white/60">
              <span
                className={`w-2 h-2 rounded-full ${
                  isOpen ? "bg-[#DDF550] animate-pulse" : "bg-rose-400"
                }`}
              />
              {isOpen ? `Aberto agora • ${deliveryTime}` : "Fechado no momento"}
            </span>

            <h3 className="leading-[0.95]">
              <span className="font-display font-black uppercase text-4xl sm:text-5xl tracking-tight block">
                SEU PRÓXIMO FAVORITO
              </span>
              <span className="font-editorial italic font-medium text-2xl sm:text-3xl text-white/80">
                está a um clique de distância.
              </span>
            </h3>
          </div>

          <div className="flex flex-wrap items-center gap-3">
            <button
              type="button"
              onClick={scrollToTop}
              className="inline-flex items-center gap-2 px-5 py-3 rounded-full bg-[#DDF550] text-[#141A07] font-black text-xs uppercase tracking-wider hover:scale-[1.03] active:scale-[0.97] transition"
            >
              <ArrowUp className="w-4 h-4 stroke-[2.75]" />
              <span>Voltar ao topo</span>
            </button>

            {whatsappUrl && (
              <a
                href={whatsappUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-2 px-5 py-3 rounded-full bg-white/10 hover:bg-white/20 border border-white/15 text-white font-extrabold text-xs uppercase tracking-wider transition"
              >
                <MessageCircle className="w-4 h-4" />
                <span>WhatsApp</span>
              </a>
            )}
          </div>
        </div>

        {/* Nome gigante da loja com letras coloridas (estilo CROWDZONE do vídeo) */}
        <div className="py-6 sm:py-8 flex justify-center overflow-hidden select-none">
          <div
            aria-label={storeName}
            className="font-display font-black uppercase leading-[0.82] tracking-[-0.03em] text-center flex flex-wrap justify-center"
            style={{
              fontSize:
                displayName.length > 14
                  ? "clamp(2.8rem, 8vw, 6.5rem)"
                  : "clamp(3.6rem, 12vw, 9.5rem)",
            }}
          >
            {letters.map((char, idx) => (
              <span
                key={`${char}-${idx}`}
                style={{
                  color:
                    char === " "
                      ? "transparent"
                      : FOOTER_LETTER_COLORS[idx % FOOTER_LETTER_COLORS.length],
                }}
              >
                {char === " " ? "\u00A0" : char}
              </span>
            ))}
          </div>
        </div>

        {/* Selo discreto da plataforma */}
        <div className="flex flex-col sm:flex-row items-center justify-between gap-2 pt-4 border-t border-white/10 text-[11px] text-white/45 font-medium">
          <div className="flex items-center gap-2">
            <span>Vitrine oficial</span>
            <img
              src="/logo.png"
              alt="meufiadim"
              className="h-5 w-auto inline-block opacity-90 brightness-110"
            />
          </div>
          <span className="inline-flex items-center gap-1.5">
            <Clock className="w-3 h-3" />
            Compre Agora, Pague Depois!
          </span>
        </div>
      </div>
    </footer>
  );
}
