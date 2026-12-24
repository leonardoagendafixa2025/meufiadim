"use client";

import { useState, useEffect } from "react";
import Link from "next/link";
import { motion, AnimatePresence } from "framer-motion";
import {
  ArrowRight,
  Sparkles,
  Check,
  Store as StoreIcon,
  BookOpen,
  Bot,
  Bike,
  ChevronLeft,
  ChevronRight,
  ShoppingBag,
} from "lucide-react";
import { HeroVideo } from "@/components/HeroVideo";
import { EDITORIAL_PALETTES } from "@/lib/store-palette";

interface HomeShowcaseHeroProps {
  isDark: boolean;
}

const SLIDES = [
  {
    id: "vitrine",
    label: "Vitrine",
    watermark: "VITRINE",
    badge: "Loja com Visual de Marca Grande",
    title: "Sua vitrine com cara de",
    italic: "marca cara.",
    desc: "Link exclusivo, cores dinâmicas por produto, frete automático por CEP, cupons e fidelidade — sem precisar baixar aplicativo.",
    statValue: "R$ 0",
    statLabel: "de mensalidade fixa",
    palette: EDITORIAL_PALETTES[1], // Matcha
    icon: StoreIcon,
  },
  {
    id: "fiado",
    label: "Fiado + Pix",
    watermark: "FIADO",
    badge: "Régua Automática 09h no Zap",
    title: "Fiado organizado e",
    italic: "pago no prazo.",
    desc: "Controle limites por cliente e deixe o robô enviar lembretes educados antes do vencimento já com o seu Pix Copia e Cola.",
    statValue: "100%",
    statLabel: "Pix direto na sua conta",
    palette: EDITORIAL_PALETTES[0], // Berry
    icon: BookOpen,
  },
  {
    id: "ia",
    label: "IA 24h",
    watermark: "IA 24H",
    badge: "Vendedor IA + Assistente Lojista",
    title: "Atendimento que vende",
    italic: "mesmo dormindo.",
    desc: "O Vendedor IA responde dúvidas, calcula frete e monta a sacola na vitrine. No Zap, você anota fiado e consulta estoque por texto.",
    statValue: "24/7",
    statLabel: "atendimento automático",
    palette: EDITORIAL_PALETTES[3], // Blueberry
    icon: Bot,
  },
  {
    id: "delivery",
    label: "Pedidos",
    watermark: "DELIVERY",
    badge: "Rastreamento ao Vivo Estilo iFood",
    title: "Cada pedido avisado",
    italic: "em tempo real.",
    desc: "Avance etapas com 1 clique (Preparo → Saiu p/ entrega → Entregue). O cliente acompanha na tela e recebe alerta no WhatsApp.",
    statValue: "0%–5%",
    statLabel: "taxa cai conforme você vende",
    palette: EDITORIAL_PALETTES[2], // Mango
    icon: Bike,
  },
];

export function HomeShowcaseHero({ isDark }: HomeShowcaseHeroProps) {
  const [activeIndex, setActiveIndex] = useState(0);
  const [isPaused, setIsPaused] = useState(false);

  useEffect(() => {
    if (isPaused) return;
    const timer = setInterval(() => {
      setActiveIndex((prev) => (prev + 1) % SLIDES.length);
    }, 6000);
    return () => clearInterval(timer);
  }, [isPaused]);

  const active = SLIDES[activeIndex];
  const palette = active.palette;

  const goPrev = () => setActiveIndex((prev) => (prev - 1 + SLIDES.length) % SLIDES.length);
  const goNext = () => setActiveIndex((prev) => (prev + 1) % SLIDES.length);

  return (
    <section
      onMouseEnter={() => setIsPaused(true)}
      onMouseLeave={() => setIsPaused(false)}
      className="relative"
    >
      <div
        className="relative overflow-hidden rounded-[32px] sm:rounded-[40px] text-white shadow-2xl shadow-black/20 ring-1 ring-white/15 transition-all duration-700"
        style={{
          background: isDark ? palette.heroBgDark : palette.heroBgLight,
        }}
      >
        {/* Luz ambiente radial sincronizada */}
        <div
          className="pointer-events-none absolute -top-28 -right-24 w-[480px] h-[480px] rounded-full blur-3xl opacity-75 transition-all duration-700"
          style={{ background: palette.heroGlow }}
        />
        <div
          className="pointer-events-none absolute -bottom-32 -left-24 w-[400px] h-[400px] rounded-full blur-3xl opacity-50 transition-all duration-700"
          style={{ background: palette.heroGlow }}
        />

        {/* Watermark gigante semitransparente atrás do conteúdo */}
        <div className="pointer-events-none absolute inset-x-0 top-1/2 -translate-y-1/2 flex justify-center overflow-hidden select-none z-0">
          <AnimatePresence mode="wait">
            <motion.span
              key={`home-wm-${active.id}`}
              initial={{ opacity: 0, scale: 0.94, y: 12 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 1.04, y: -10 }}
              transition={{ duration: 0.45, ease: "easeOut" }}
              className="font-display font-black uppercase leading-none tracking-[-0.04em] whitespace-nowrap text-[clamp(6rem,20vw,16rem)]"
              style={{ color: palette.watermarkColor }}
            >
              {active.watermark}
            </motion.span>
          </AnimatePresence>
        </div>

        {/* Conteúdo Principal */}
        <div className="relative z-10 px-5 sm:px-8 lg:px-12 pt-7 pb-6 sm:pt-10 sm:pb-8">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-10 items-center">
            {/* Esquerda: Copy Editorial + Preço/Destaque + CTAs */}
            <div className="lg:col-span-7 text-center lg:text-left space-y-5">
              <AnimatePresence mode="wait">
                <motion.div
                  key={`home-copy-${active.id}`}
                  initial={{ opacity: 0, y: 16 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -12 }}
                  transition={{ duration: 0.35, ease: "easeOut" }}
                  className="space-y-4 sm:space-y-5"
                >
                  <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-white/15 backdrop-blur-md border border-white/25 text-[11px] font-black uppercase tracking-widest">
                    <Sparkles className="w-3.5 h-3.5 text-[#DDF550]" />
                    <span>{active.badge}</span>
                  </div>

                  <h1 className="leading-[0.92] tracking-tight drop-shadow-sm">
                    <span className="font-display font-black uppercase text-4xl sm:text-6xl lg:text-[68px] block">
                      {active.title}
                    </span>
                    <span className="font-editorial italic font-semibold text-4xl sm:text-6xl lg:text-[64px] text-[#FEF9C3] block mt-1">
                      {active.italic}
                    </span>
                  </h1>

                  <p className="text-sm sm:text-base lg:text-lg text-white/90 font-medium max-w-xl mx-auto lg:mx-0 leading-relaxed">
                    {active.desc}
                  </p>

                  {/* Destaque numérico estilo preço da vitrine */}
                  <div className="flex items-baseline justify-center lg:justify-start gap-3 pt-1">
                    <span className="font-display font-black text-5xl sm:text-6xl tracking-tight leading-none">
                      {active.statValue}
                    </span>
                    <span className="text-xs sm:text-sm font-extrabold uppercase tracking-wider text-white/80">
                      {active.statLabel}
                    </span>
                  </div>
                </motion.div>
              </AnimatePresence>

              {/* CTAs Elétricos */}
              <div className="flex flex-wrap items-center justify-center lg:justify-start gap-3 pt-2">
                <Link
                  href="/login"
                  style={{ backgroundColor: palette.ctaBg, color: palette.ctaText }}
                  className="group inline-flex items-center justify-center gap-2 px-7 py-4 rounded-full font-black text-xs sm:text-sm uppercase tracking-wider shadow-xl shadow-black/25 hover:scale-[1.03] active:scale-[0.97] transition-all min-h-[50px]"
                >
                  <span>Criar minha loja grátis</span>
                  <ArrowRight className="w-4 h-4 stroke-[2.75] transition-transform group-hover:translate-x-1" />
                </Link>

                <a
                  href="#lojas"
                  className="inline-flex items-center justify-center gap-2 px-6 py-4 rounded-full bg-white/15 hover:bg-white/25 backdrop-blur-md border border-white/25 text-white font-extrabold text-xs sm:text-sm uppercase tracking-wider transition-all active:scale-[0.97] min-h-[50px]"
                >
                  <ShoppingBag className="w-4 h-4" />
                  <span>Buscar lojas perto</span>
                </a>
              </div>

              {/* Selos rápidos */}
              <div className="flex flex-wrap items-center justify-center lg:justify-start gap-x-5 gap-y-2 pt-2 text-[11px] sm:text-xs font-bold text-white/85">
                <span className="inline-flex items-center gap-1.5">
                  <Check className="w-3.5 h-3.5 text-[#DDF550] stroke-[3]" />
                  R$ 0 mensalidade
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <Check className="w-3.5 h-3.5 text-[#DDF550] stroke-[3]" />
                  0% a 5% (teto R$ 299/mês)
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <Check className="w-3.5 h-3.5 text-[#DDF550] stroke-[3]" />
                  Pix direto na sua conta
                </span>
              </div>
            </div>

            {/* Direita: Mockup Celular Real com Badges Flutuantes */}
            <div className="lg:col-span-5 relative flex justify-center">
              <div
                className="pointer-events-none absolute inset-6 rounded-full blur-3xl opacity-60 transition-all duration-700"
                style={{ background: palette.heroGlow }}
              />

              <div className="relative z-10 scale-[0.92] sm:scale-100">
                <HeroVideo />

                {/* Badge Flutuante 1 */}
                <motion.div
                  initial={{ opacity: 0, x: -24, y: 12 }}
                  animate={{ opacity: 1, x: 0, y: 0 }}
                  transition={{ delay: 0.45, duration: 0.55 }}
                  className="hidden sm:flex absolute -left-10 top-14 bg-white/95 dark:bg-slate-950/90 backdrop-blur-md p-3 rounded-2xl border border-white/40 dark:border-white/15 shadow-2xl items-center gap-2.5 z-20"
                >
                  <div className="w-9 h-9 rounded-xl bg-emerald-500 text-white flex items-center justify-center shrink-0">
                    <Bike className="w-4 h-4" />
                  </div>
                  <div className="text-left">
                    <p className="text-[10px] text-slate-400 font-bold uppercase tracking-wider leading-none">
                      Ao vivo
                    </p>
                    <p className="text-xs font-black text-slate-900 dark:text-white mt-0.5 whitespace-nowrap">
                      Saiu p/ entrega • Zap
                    </p>
                  </div>
                </motion.div>

                {/* Badge Flutuante 2 */}
                <motion.div
                  initial={{ opacity: 0, x: 24, y: -12 }}
                  animate={{ opacity: 1, x: 0, y: 0 }}
                  transition={{ delay: 0.65, duration: 0.55 }}
                  className="hidden sm:flex absolute -right-8 bottom-20 bg-white/95 dark:bg-slate-950/90 backdrop-blur-md p-3 rounded-2xl border border-white/40 dark:border-white/15 shadow-2xl items-center gap-2.5 z-20"
                >
                  <div className="w-9 h-9 rounded-xl bg-slate-900 text-[#DDF550] flex items-center justify-center shrink-0">
                    <Bot className="w-4 h-4" />
                  </div>
                  <div className="text-left">
                    <p className="text-[10px] text-slate-400 font-bold uppercase tracking-wider leading-none">
                      IA + Régua 09h
                    </p>
                    <p className="text-xs font-black text-slate-900 dark:text-white mt-0.5 whitespace-nowrap">
                      Venda e Pix automáticos
                    </p>
                  </div>
                </motion.div>
              </div>
            </div>
          </div>

          {/* Barra Inferior: Seletor Interativo de Pilares (troca a cor do site todo) */}
          <div className="flex flex-col sm:flex-row items-center justify-between gap-3 pt-6 mt-6 border-t border-white/15">
            <div className="flex items-center gap-2 w-full sm:w-auto justify-center sm:justify-start">
              <button
                type="button"
                onClick={goPrev}
                aria-label="Destaque anterior"
                className="w-9 h-9 rounded-full bg-white/15 hover:bg-white/25 border border-white/20 flex items-center justify-center transition active:scale-90 shrink-0"
              >
                <ChevronLeft className="w-4 h-4" />
              </button>

              <div className="flex items-center gap-1.5 overflow-x-auto scrollbar-none py-0.5">
                {SLIDES.map((s, idx) => {
                  const Icon = s.icon;
                  const isSelected = idx === activeIndex;
                  return (
                    <button
                      key={s.id}
                      type="button"
                      onClick={() => setActiveIndex(idx)}
                      className={`inline-flex items-center gap-1.5 px-3.5 py-2 rounded-full text-[11px] font-black uppercase tracking-wider transition-all shrink-0 ${
                        isSelected
                          ? "bg-white text-slate-950 shadow-lg scale-[1.03]"
                          : "bg-white/10 text-white/85 hover:bg-white/20 border border-white/15"
                      }`}
                    >
                      <Icon className="w-3.5 h-3.5" />
                      <span>{s.label}</span>
                    </button>
                  );
                })}
              </div>

              <button
                type="button"
                onClick={goNext}
                aria-label="Próximo destaque"
                className="w-9 h-9 rounded-full bg-white/15 hover:bg-white/25 border border-white/20 flex items-center justify-center transition active:scale-90 shrink-0"
              >
                <ChevronRight className="w-4 h-4" />
              </button>
            </div>

            <span className="text-[11px] font-bold uppercase tracking-widest text-white/65 hidden md:inline">
              Toque nos botões para explorar cada recurso
            </span>
          </div>
        </div>
      </div>
    </section>
  );
}
