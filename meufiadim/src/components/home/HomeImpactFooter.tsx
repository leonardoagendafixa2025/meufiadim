"use client";

import Link from "next/link";
import { ArrowRight, MessageCircle } from "lucide-react";
import { FOOTER_LETTER_COLORS } from "@/lib/store-palette";

const BRAND_LETTERS = "MEUFIADIM".split("");

export function HomeImpactFooter() {
  return (
    <footer className="mt-16 sm:mt-24 bg-[#0A0B0F] text-white overflow-hidden border-t border-white/10 pb-20 sm:pb-0">
      <div className="max-w-6xl mx-auto px-5 sm:px-8 pt-14 sm:pt-20 pb-8">
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-8 pb-12 border-b border-white/10">
          <div className="space-y-3 max-w-lg">
            <span className="inline-flex items-center gap-2 text-[10px] font-black uppercase tracking-widest text-white/60">
              <span className="w-2 h-2 rounded-full bg-[#DDF550] animate-pulse" />
              R$ 0 de mensalidade • Taxa de 0% a 5% (teto R$ 299/mês)
            </span>

            <h3 className="leading-[0.94]">
              <span className="font-display font-black uppercase text-4xl sm:text-6xl tracking-tight block">
                SEU NEGÓCIO
              </span>
              <span className="font-editorial italic font-medium text-3xl sm:text-4xl text-white/80">
                no próximo nível hoje mesmo.
              </span>
            </h3>
          </div>

          <div className="flex flex-wrap items-center gap-3">
            <Link
              href="/login"
              className="group inline-flex items-center gap-2 px-6 py-3.5 rounded-full bg-[#DDF550] text-[#141A07] font-black text-xs uppercase tracking-wider hover:scale-[1.03] active:scale-[0.97] transition"
            >
              <span>Criar loja grátis</span>
              <ArrowRight className="w-4 h-4 stroke-[2.75] transition-transform group-hover:translate-x-1" />
            </Link>

            <a
              href="https://wa.me/553190137999"
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-2 px-5 py-3.5 rounded-full bg-white/10 hover:bg-white/20 border border-white/15 text-white font-extrabold text-xs uppercase tracking-wider transition"
            >
              <MessageCircle className="w-4 h-4" />
              <span>Suporte Zap</span>
            </a>
          </div>
        </div>

        {/* Nome gigante colorido estilo CROWDZONE */}
        <div className="py-8 sm:py-10 flex justify-center overflow-hidden select-none">
          <div
            aria-label="MEUFIADIM"
            className="font-display font-black uppercase leading-[0.82] tracking-[-0.03em] text-center flex justify-center"
            style={{ fontSize: "clamp(3.6rem, 15vw, 12rem)" }}
          >
            {BRAND_LETTERS.map((char, idx) => (
              <span
                key={`${char}-${idx}`}
                style={{ color: FOOTER_LETTER_COLORS[idx % FOOTER_LETTER_COLORS.length] }}
              >
                {char}
              </span>
            ))}
          </div>
        </div>

        {/* Links e copyright */}
        <div className="flex flex-col sm:flex-row items-center justify-between gap-4 pt-6 border-t border-white/10 text-xs text-white/50 font-semibold">
          <div className="flex items-center gap-3">
            <img
              src="/logo.png"
              alt="meufiadim"
              className="h-6 w-auto object-contain brightness-110"
            />
            <span>© {new Date().getFullYear()} meufiadim. Todos os direitos reservados.</span>
          </div>

          <div className="flex flex-wrap items-center justify-center gap-5">
            <a href="#lojas" className="hover:text-[#DDF550] transition">
              Lojas
            </a>
            <a href="#recursos" className="hover:text-[#DDF550] transition">
              Recursos
            </a>
            <a href="#ia-whatsapp" className="hover:text-[#DDF550] transition">
              IA + WhatsApp
            </a>
            <a href="#simulador" className="hover:text-[#DDF550] transition">
              Simulador
            </a>
            <a href="#precos" className="hover:text-[#DDF550] transition">
              Preços
            </a>
            <Link href="/login" className="hover:text-[#DDF550] transition">
              Entrar
            </Link>
          </div>
        </div>
      </div>
    </footer>
  );
}
