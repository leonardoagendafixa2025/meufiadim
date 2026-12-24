"use client";

import { useState, useEffect } from "react";
import Link from "next/link";
import { motion, AnimatePresence } from "framer-motion";
import {
  ArrowRight,
  Sparkles,
  BookOpen,
  ChevronDown,
  ShoppingBag,
  Check,
  Bot,
  Bike,
  Tag,
  Award,
  BarChart3,
  CalendarClock,
  ChefHat,
  CheckCircle2,
  BellRing,
  MapPin,
  AlertTriangle,
  Sun,
  Moon,
} from "lucide-react";
import { HomeShowcaseHero } from "@/components/home/HomeShowcaseHero";
import { HomeImpactFooter } from "@/components/home/HomeImpactFooter";
import { NearbyStoresSection } from "@/components/home/NearbyStoresSection";
import { NearbyOffersStrip } from "@/components/home/NearbyOffersStrip";
import { EDITORIAL_PALETTES } from "@/lib/store-palette";
import {
  COMMISSION_TIERS,
  MONTHLY_FEE_CAP,
  calculateProgressiveCommission,
} from "@/lib/pricing";

const THEME_KEY = "meufiadim_home_theme";

export default function LandingPage() {
  const [isDark, setIsDark] = useState(false);
  const [fiadoMensal, setFiadoMensal] = useState<number>(3500);
  const [openFaq, setOpenFaq] = useState<number | null>(null);
  const [activeSegment, setActiveSegment] = useState<number>(0);

  useEffect(() => {
    try {
      const saved = localStorage.getItem(THEME_KEY);
      if (saved === "dark") setIsDark(true);
    } catch {}
  }, []);

  const toggleTheme = () => {
    setIsDark((prev) => {
      const next = !prev;
      try {
        localStorage.setItem(THEME_KEY, next ? "dark" : "light");
      } catch {}
      return next;
    });
  };

  const segmentos = [
    {
      title: "Mercadinhos & Mercearias",
      desc: "Anote o fiado com limite por cliente, controle estoque baixo com 1 clique e envie cobrança automática com Pix Copia e Cola no WhatsApp.",
      badge: "Mais Popular",
      metric: "+42% recebimento no prazo",
      palette: EDITORIAL_PALETTES[1],
    },
    {
      title: "Marmitarias, Adegas & Lanches",
      desc: "Vitrine rápida com cálculo de frete por CEP/bairro, rastreamento ao vivo estilo iFood (Em preparo → Saiu p/ entrega) e aviso automático no Zap.",
      badge: "Delivery & Balcão",
      metric: "Zero pergunta repetida no Zap",
      palette: EDITORIAL_PALETTES[2],
    },
    {
      title: "Lojas de Roupas & Varejo",
      desc: "Crie cupons de desconto, ative cartão fidelidade por celular e venda no crediário/encomenda sabendo exatamente quando cada cliente vence.",
      badge: "Fidelidade & Cupons",
      metric: "Clientes compram mais vezes",
      palette: EDITORIAL_PALETTES[0],
    },
    {
      title: "Encomendas & Autônomos",
      desc: "Agende encomendas para datas futuras com pagamento programado, deixe o Vendedor IA tirar dúvidas 24h e receba direto no seu Pix.",
      badge: "IA 24 Horas",
      metric: "Atendimento até fora do horário",
      palette: EDITORIAL_PALETTES[3],
    },
  ];

  const faqs = [
    {
      q: "Preciso ter CNPJ para usar o meufiadim?",
      a: "Não! O meufiadim foi feito para comerciantes locais, autônomos, lanchonetes e pequenos negócios. Você pode se cadastrar e cadastrar sua chave Pix usando CPF, CNPJ, e-mail ou celular.",
    },
    {
      q: "O dinheiro das vendas e do Pix cai direto na minha conta?",
      a: "Sim, 100%! Todo código Pix enviado aos seus clientes pelo robô usa a sua própria chave Pix cadastrada no painel. O valor vai direto da conta do cliente para a sua conta bancária sem intermediários.",
    },
    {
      q: "Como funcionam o Vendedor IA e o Assistente no WhatsApp?",
      a: "Na sua vitrine online, um Vendedor IA atende clientes 24h respondendo dúvidas de cardápio, calculando frete por CEP e adicionando itens direto na sacola. Para você lojista, o Assistente no painel e no WhatsApp mostra quem está devendo, estoque baixo, pedidos abertos e até anota vendas no fiado por texto.",
    },
    {
      q: "Como funciona o rastreamento ao vivo dos pedidos?",
      a: "Quando o cliente pede na sua vitrine, você avança o status com 1 clique no painel (Recebido → Em Preparo → Saiu para Entrega / Pronto p/ Retirada → Entregue). O cliente acompanha a barra em tempo real e recebe aviso automático no WhatsApp a cada mudança.",
    },
    {
      q: "Como funciona a Régua Automática de Cobrança de Fiado?",
      a: "Você escolhe no painel se quer lembrar o cliente alguns dias antes do vencimento, no dia exato e após X dias de atraso. Todos os dias às 09h o robô envia mensagens educadas (sem repetir no mesmo dia) já com o Pix Copia e Cola pronto.",
    },
    {
      q: "Existe mensalidade fixa ou taxa de adesão?",
      a: `Zero mensalidade fixa! Até R$ 1.000/mês vendidos você paga 0% (grátis). Depois a taxa é progressiva e diminui conforme você vende: 5% (de R$ 1.001 a R$ 3.000), 3,5% (de R$ 3.001 a R$ 7.000) e 2% (acima de R$ 7.000), com teto máximo de R$ ${MONTHLY_FEE_CAP}/mês.`,
    },
    {
      q: "Funciona no celular sem precisar baixar nada?",
      a: "Sim! O sistema é 100% online e instalável como aplicativo (PWA) no Android, iPhone ou computador. Seus clientes também não precisam instalar nada — compram direto pelo link da sua loja e acompanham tudo no celular e no WhatsApp.",
    },
  ];

  const recuperacaoEstimada = Math.round(fiadoMensal * 0.94);
  const horasEconomizadas = Math.round((fiadoMensal / 300) * 1.8);
  const commissionInfo = calculateProgressiveCommission(fiadoMensal);
  const taxaPlataforma = commissionInfo.feeAmount;

  return (
    <div
      className={`min-h-screen transition-colors duration-300 font-sans selection:bg-[#DDF550] selection:text-[#141A07] ${
        isDark ? "dark bg-[#0B0D12] text-slate-100" : "bg-[#F5F3EE] text-slate-900"
      }`}
    >
      {/* Header Flutuante Glass */}
      <header className="sticky top-0 z-50 pt-3 pb-2.5 px-3 sm:px-6 backdrop-blur-xl bg-[#F5F3EE]/80 dark:bg-[#0B0D12]/80 border-b border-slate-200/70 dark:border-white/10 transition-colors">
        <nav className="max-w-6xl mx-auto flex items-center justify-between gap-3">
          <Link href="/" className="flex items-center gap-2 group shrink-0">
            <img
              src="/logo.png"
              alt="meufiadim"
              className="h-9 sm:h-10 w-auto object-contain transition-transform group-hover:scale-105"
            />
          </Link>

          <div className="hidden lg:flex items-center gap-6 text-xs font-extrabold uppercase tracking-wider text-slate-600 dark:text-slate-300">
            <a href="#lojas" className="hover:text-emerald-600 dark:hover:text-[#DDF550] transition">
              Lojas
            </a>
            <a href="#recursos" className="hover:text-emerald-600 dark:hover:text-[#DDF550] transition">
              Recursos
            </a>
            <a href="#ia-whatsapp" className="hover:text-emerald-600 dark:hover:text-[#DDF550] transition">
              IA + WhatsApp
            </a>
            <a href="#simulador" className="hover:text-emerald-600 dark:hover:text-[#DDF550] transition">
              Simulador
            </a>
            <a href="#precos" className="hover:text-emerald-600 dark:hover:text-[#DDF550] transition">
              Preço
            </a>
            <a href="#faq" className="hover:text-emerald-600 dark:hover:text-[#DDF550] transition">
              FAQ
            </a>
          </div>

          <div className="flex items-center gap-2">
            {/* Alternador Claro / Escuro */}
            <button
              type="button"
              onClick={toggleTheme}
              aria-label="Alternar tema claro ou escuro"
              className="w-10 h-10 rounded-full bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 shadow-xs flex items-center justify-center text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 active:scale-95 transition-all"
            >
              {isDark ? (
                <Sun className="w-4 h-4 text-amber-400 stroke-[2.2]" />
              ) : (
                <Moon className="w-4 h-4 text-slate-700 stroke-[2.2]" />
              )}
            </button>

            <Link
              href="/login"
              className="hidden sm:inline-flex px-4 py-2 text-xs font-black uppercase tracking-wider text-slate-700 dark:text-slate-200 hover:text-emerald-600 dark:hover:text-[#DDF550] rounded-full transition"
            >
              Entrar
            </Link>

            <Link
              href="/login"
              className="inline-flex items-center gap-1.5 bg-slate-900 dark:bg-[#DDF550] hover:bg-black dark:hover:brightness-95 text-white dark:text-[#141A07] px-4 sm:px-5 py-2.5 rounded-full font-black text-xs uppercase tracking-wider shadow-md active:scale-95 transition whitespace-nowrap"
            >
              <span>Criar loja grátis</span>
            </Link>
          </div>
        </nav>
      </header>

      <main className="max-w-6xl mx-auto px-3 sm:px-6 pt-4 sm:pt-6 space-y-10 sm:space-y-16">
        {/* ========================================================================= */}
        {/* 1. HERO SHOWCASE CINEMATOGRÁFICO (cores dinâmicas + watermark + celular)  */}
        {/* ========================================================================= */}
        <HomeShowcaseHero isDark={isDark} />

        {/* ========================================================================= */}
        {/* 2. DUAS ENTRADAS RÁPIDAS: QUERO COMPRAR / QUERO VENDER                    */}
        {/* ========================================================================= */}
        <section className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <a
            href="#lojas"
            className="group bg-white dark:bg-slate-900 hover:bg-emerald-50/40 dark:hover:bg-slate-800/80 rounded-[28px] p-5 sm:p-6 border border-slate-200/80 dark:border-white/10 shadow-sm hover:shadow-xl hover:-translate-y-0.5 transition-all flex items-center justify-between gap-4 active:scale-[0.99]"
          >
            <div className="flex items-center gap-4 min-w-0">
              <div className="w-12 h-12 rounded-2xl bg-[#059669] text-white flex items-center justify-center shrink-0 shadow-md shadow-emerald-600/25">
                <ShoppingBag className="w-6 h-6" />
              </div>
              <div className="min-w-0">
                <h2 className="font-display font-black uppercase text-2xl leading-none text-slate-900 dark:text-white group-hover:text-emerald-700 dark:group-hover:text-[#DDF550] transition-colors">
                  Quero comprar
                </h2>
                <p className="text-xs sm:text-sm text-slate-500 dark:text-slate-400 truncate mt-1 font-medium">
                  Busque lojas perto de você pelo CEP
                </p>
              </div>
            </div>
            <ArrowRight className="w-5 h-5 text-[#059669] dark:text-[#DDF550] shrink-0 transition-transform group-hover:translate-x-1" />
          </a>

          <Link
            href="/login"
            className="group bg-[#0A0B0F] hover:bg-black rounded-[28px] p-5 sm:p-6 border border-white/10 shadow-lg hover:shadow-xl hover:-translate-y-0.5 transition-all flex items-center justify-between gap-4 active:scale-[0.99]"
          >
            <div className="flex items-center gap-4 min-w-0">
              <div className="w-12 h-12 rounded-2xl bg-[#DDF550] text-[#141A07] flex items-center justify-center shrink-0 shadow-md">
                <Sparkles className="w-6 h-6" />
              </div>
              <div className="min-w-0">
                <h2 className="font-display font-black uppercase text-2xl leading-none text-white">
                  Quero vender
                </h2>
                <p className="text-xs sm:text-sm text-white/70 truncate mt-1 font-medium">
                  Crie sua loja grátis e controle o fiado
                </p>
              </div>
            </div>
            <ArrowRight className="w-5 h-5 text-[#DDF550] shrink-0 transition-transform group-hover:translate-x-1" />
          </Link>
        </section>

        {/* ========================================================================= */}
        {/* 3. OFERTAS PERTO DE VOCÊ (Cards Editoriais Coloridos)                     */}
        {/* ========================================================================= */}
        <NearbyOffersStrip isDark={isDark} />

        {/* ========================================================================= */}
        {/* 4. ENCONTRE LOJAS PERTO DE VOCÊ (ESTILO IFOOD / EDITORIAL)                */}
        {/* ========================================================================= */}
        <NearbyStoresSection />

        {/* ========================================================================= */}
        {/* 5. NUMBERS / IMPACT STRIP                                                 */}
        {/* ========================================================================= */}
        <section className="bg-[#0A0B0F] text-white rounded-[32px] sm:rounded-[40px] p-8 sm:p-12 shadow-2xl border border-white/10 relative overflow-hidden">
          <div className="pointer-events-none absolute -top-20 right-0 w-96 h-96 bg-emerald-500/15 rounded-full blur-3xl" />
          <div className="pointer-events-none absolute -bottom-24 left-0 w-80 h-80 bg-fuchsia-500/10 rounded-full blur-3xl" />

          <div className="relative z-10 grid grid-cols-2 md:grid-cols-4 gap-8 text-center divide-y md:divide-y-0 md:divide-x divide-white/10">
            <div className="pt-4 md:pt-0">
              <p className="font-display font-black text-5xl sm:text-6xl text-[#DDF550] tracking-tight leading-none">
                24/7
              </p>
              <p className="text-xs sm:text-sm text-white/65 mt-2 font-medium">
                Vendedor IA na vitrine e no WhatsApp
              </p>
            </div>
            <div className="pt-4 md:pt-0">
              <p className="font-display font-black text-5xl sm:text-6xl text-[#FBBF24] tracking-tight leading-none">
                R$ 0
              </p>
              <p className="text-xs sm:text-sm text-white/65 mt-2 font-medium">
                De mensalidade fixa ou taxa de adesão
              </p>
            </div>
            <div className="pt-4 md:pt-0">
              <p className="font-display font-black text-4xl sm:text-5xl text-[#F472B6] tracking-tight leading-none">
                0%–5%
              </p>
              <p className="text-xs sm:text-sm text-white/65 mt-2 font-medium">
                Taxa que cai quanto mais você vende (teto R$ {MONTHLY_FEE_CAP})
              </p>
            </div>
            <div className="pt-4 md:pt-0">
              <p className="font-display font-black text-5xl sm:text-6xl text-[#38BDF8] tracking-tight leading-none">
                100%
              </p>
              <p className="text-xs sm:text-sm text-white/65 mt-2 font-medium">
                Do Pix direto para sua conta bancária
              </p>
            </div>
          </div>
        </section>

        {/* ========================================================================= */}
        {/* 6. BENTO GRID EDITORIAL DE RECURSOS                                       */}
        {/* ========================================================================= */}
        <section id="recursos" className="space-y-8 sm:space-y-10 scroll-mt-24">
          <div className="text-center max-w-2xl mx-auto space-y-3">
            <span className="inline-flex items-center gap-1.5 text-[10px] font-black uppercase tracking-widest text-emerald-700 dark:text-[#DDF550] bg-emerald-50 dark:bg-white/10 px-3.5 py-1.5 rounded-full border border-emerald-200/70 dark:border-white/15">
              Ecossistema Completo
            </span>
            <h2 className="leading-[0.94] text-slate-900 dark:text-white">
              <span className="font-display font-black uppercase text-4xl sm:text-6xl tracking-tight block">
                TUDO O QUE SUA LOJA PRECISA
              </span>
              <span className="font-editorial italic font-medium text-2xl sm:text-4xl text-slate-600 dark:text-slate-300">
                em um só lugar.
              </span>
            </h2>
            <p className="text-slate-600 dark:text-slate-400 text-sm sm:text-base font-medium">
              Do cardápio online ao fiado cobrado no automático, com Inteligência Artificial,
              controle de estoque e acompanhamento ao vivo de cada pedido.
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
            {/* Card 1: Caderninho + Régua Automática */}
            <div className="md:col-span-2 bg-white dark:bg-slate-900 rounded-[32px] p-7 sm:p-8 border border-slate-200/80 dark:border-white/10 shadow-sm hover:shadow-xl transition-all space-y-6 flex flex-col justify-between">
              <div className="space-y-3">
                <div className="flex flex-wrap items-center gap-2.5">
                  <div className="w-11 h-11 rounded-2xl bg-emerald-100 dark:bg-emerald-950/60 text-emerald-700 dark:text-[#DDF550] flex items-center justify-center">
                    <BookOpen className="w-5 h-5" />
                  </div>
                  <span className="inline-flex items-center gap-1.5 text-[10px] font-black uppercase tracking-wider px-2.5 py-1 rounded-full bg-amber-50 dark:bg-amber-950/60 text-amber-800 dark:text-amber-300 border border-amber-200 dark:border-amber-800/60">
                    <BellRing className="w-3 h-3" /> Régua Automática 09h
                  </span>
                </div>
                <h3 className="font-display font-black uppercase text-2xl sm:text-3xl leading-tight text-slate-900 dark:text-white">
                  Caderninho Digital com Limite &amp; Cobrança Automática
                </h3>
                <p className="text-slate-600 dark:text-slate-300 leading-relaxed text-sm sm:text-base font-medium">
                  Controle saldos, limites de crédito e pagamentos parciais em tempo real. Ative a
                  régua automática e o robô lembra antes do vencimento, no dia exato e após atraso
                  já enviando seu Pix Copia e Cola — sem repetir mensagens no mesmo dia.
                </p>
              </div>

              <div className="bg-[#F5F3EE] dark:bg-slate-950 border border-slate-200/80 dark:border-white/10 rounded-2xl p-4 space-y-3">
                <div className="flex items-center justify-between text-[11px] font-extrabold uppercase tracking-wider text-slate-400">
                  <span>Cliente • Vencimento</span>
                  <span>Saldo / Limite</span>
                </div>
                <div className="bg-white dark:bg-slate-900 p-3.5 rounded-xl border border-slate-200/60 dark:border-white/10 flex items-center justify-between shadow-xs">
                  <div className="flex items-center gap-3">
                    <div className="w-9 h-9 rounded-full bg-emerald-100 dark:bg-emerald-950 text-emerald-700 dark:text-[#DDF550] font-black text-xs flex items-center justify-center">
                      JS
                    </div>
                    <div>
                      <p className="text-sm font-black text-slate-900 dark:text-white">João Silva</p>
                      <p className="text-[11px] text-amber-600 dark:text-amber-400 font-semibold">
                        Lembrete automático agendado
                      </p>
                    </div>
                  </div>
                  <div className="text-right">
                    <p className="font-display font-black text-xl text-rose-600 dark:text-rose-400 leading-none">
                      R$ 145,00
                    </p>
                    <p className="text-[11px] text-slate-400 mt-0.5">Limite: R$ 300,00</p>
                  </div>
                </div>
              </div>
            </div>

            {/* Card 2: Rastreamento ao Vivo (Card Editorial Escuro/Berry) */}
            <div
              className="relative overflow-hidden text-white rounded-[32px] p-7 sm:p-8 shadow-xl flex flex-col justify-between space-y-6"
              style={{
                background: isDark
                  ? EDITORIAL_PALETTES[0].cardBgDark
                  : EDITORIAL_PALETTES[0].cardBgLight,
              }}
            >
              <span
                className="pointer-events-none select-none absolute -top-4 -right-3 font-display font-black uppercase text-8xl leading-none"
                style={{ color: EDITORIAL_PALETTES[0].watermarkColor }}
              >
                LIVE
              </span>

              <div className="relative z-10 space-y-3">
                <div className="w-11 h-11 rounded-2xl bg-white/15 backdrop-blur-md text-white flex items-center justify-center">
                  <Bike className="w-5 h-5" />
                </div>
                <h3 className="font-display font-black uppercase text-2xl sm:text-3xl leading-tight">
                  Rastreamento ao Vivo
                </h3>
                <p className="text-white/90 text-sm leading-relaxed font-medium">
                  Avance o status no painel com 1 clique. O cliente acompanha na tela em tempo real e
                  recebe aviso automático no WhatsApp em cada etapa.
                </p>
              </div>

              <div className="relative z-10 bg-black/25 backdrop-blur-sm border border-white/15 rounded-2xl p-3.5 grid grid-cols-4 gap-1 text-center">
                {[
                  { label: "Recebido", icon: CheckCircle2, active: true },
                  { label: "Preparo", icon: ChefHat, active: true },
                  { label: "A caminho", icon: Bike, active: true },
                  { label: "Entregue", icon: ShoppingBag, active: false },
                ].map((s) => {
                  const Icon = s.icon;
                  return (
                    <div key={s.label} className="flex flex-col items-center gap-1">
                      <div
                        className={`w-8 h-8 rounded-full flex items-center justify-center ${
                          s.active ? "bg-[#DDF550] text-[#141A07]" : "bg-white/15 text-white/60"
                        }`}
                      >
                        <Icon className="w-3.5 h-3.5" />
                      </div>
                      <span className="text-[10px] font-bold text-white/90">{s.label}</span>
                    </div>
                  );
                })}
              </div>
            </div>

            {/* Card 3: Vendedor IA + Assistente IA (Editorial Matcha) */}
            <div
              id="ia-whatsapp"
              className="md:col-span-2 scroll-mt-24 relative overflow-hidden text-white rounded-[32px] p-7 sm:p-8 shadow-xl flex flex-col justify-between space-y-6"
              style={{
                background: isDark
                  ? EDITORIAL_PALETTES[1].heroBgDark
                  : EDITORIAL_PALETTES[1].heroBgLight,
              }}
            >
              <span
                className="pointer-events-none select-none absolute -bottom-6 -right-4 font-display font-black uppercase text-[9rem] leading-none"
                style={{ color: EDITORIAL_PALETTES[1].watermarkColor }}
              >
                IA
              </span>

              <div className="relative z-10 space-y-3">
                <div className="flex flex-wrap items-center gap-2.5">
                  <div className="w-11 h-11 rounded-2xl bg-white/15 backdrop-blur-md text-white flex items-center justify-center">
                    <Bot className="w-5 h-5" />
                  </div>
                  <span className="text-[10px] font-black uppercase tracking-widest px-3 py-1 rounded-full bg-[#DDF550] text-[#141A07]">
                    IA + WhatsApp Integrados
                  </span>
                </div>
                <h3 className="font-display font-black uppercase text-2xl sm:text-3xl leading-tight">
                  Vendedor IA para Clientes + Assistente IA para o Lojista
                </h3>
                <p className="text-white/90 text-sm sm:text-base leading-relaxed font-medium">
                  Na vitrine, o <strong>Vendedor IA</strong> tira dúvidas de cardápio, calcula frete
                  pelo CEP e coloca itens direto na sacola. No WhatsApp ou no painel, você comanda
                  sua loja por mensagem: consulte devedores, estoque baixo, pedidos abertos ou
                  diga <em>&ldquo;anota 45 no fiado do João&rdquo;</em>.
                </p>
              </div>

              <div className="relative z-10 grid sm:grid-cols-2 gap-3 text-xs">
                <div className="bg-black/25 backdrop-blur-sm border border-white/15 rounded-2xl p-4 space-y-1">
                  <p className="font-black uppercase tracking-wider text-[#DDF550]">
                    🛍️ Cliente na Vitrine
                  </p>
                  <p className="text-white/90 font-medium">
                    &ldquo;Quanto fica o frete para 30130-000 e tem coca 2L?&rdquo; → IA calcula e
                    adiciona na sacola!
                  </p>
                </div>
                <div className="bg-black/25 backdrop-blur-sm border border-white/15 rounded-2xl p-4 space-y-1">
                  <p className="font-black uppercase tracking-wider text-[#FEF08A]">
                    📱 Lojista no WhatsApp
                  </p>
                  <p className="text-white/90 font-medium">
                    &ldquo;Anota R$ 45 no fiado do João&rdquo; → Saldo atualizado e comprovante
                    enviado na hora!
                  </p>
                </div>
              </div>
            </div>

            {/* Card 4: Frete por CEP & Vitrine */}
            <div className="bg-white dark:bg-slate-900 rounded-[32px] p-7 border border-slate-200/80 dark:border-white/10 shadow-sm hover:shadow-xl transition-all space-y-4 flex flex-col justify-between">
              <div className="space-y-3">
                <div className="w-11 h-11 rounded-2xl bg-sky-100 dark:bg-sky-950/60 text-sky-700 dark:text-sky-300 flex items-center justify-center">
                  <MapPin className="w-5 h-5" />
                </div>
                <h3 className="font-display font-black uppercase text-2xl leading-tight text-slate-900 dark:text-white">
                  Vitrine Própria &amp; Frete por CEP
                </h3>
                <p className="text-slate-600 dark:text-slate-300 text-sm leading-relaxed font-medium">
                  Link exclusivo com sua logo e cores, fotos otimizadas, bairros atendidos, faixas de
                  CEP automáticas via ViaCEP, botão Aberto/Fechado e retirada no balcão.
                </p>
              </div>
              <div className="text-[11px] font-bold text-sky-700 dark:text-sky-300 bg-sky-50 dark:bg-sky-950/50 border border-sky-200/70 dark:border-sky-800/60 rounded-xl px-3 py-2">
                ✓ Área do cliente com login por celular e senha
              </div>
            </div>

            {/* Card 5: Encomendas Programadas */}
            <div className="bg-white dark:bg-slate-900 rounded-[32px] p-7 border border-slate-200/80 dark:border-white/10 shadow-sm hover:shadow-xl transition-all space-y-4">
              <div className="w-11 h-11 rounded-2xl bg-amber-100 dark:bg-amber-950/60 text-amber-700 dark:text-amber-300 flex items-center justify-center">
                <CalendarClock className="w-5 h-5" />
              </div>
              <h3 className="font-display font-black uppercase text-2xl leading-tight text-slate-900 dark:text-white">
                Encomendas Programadas
              </h3>
              <p className="text-slate-600 dark:text-slate-300 text-sm leading-relaxed font-medium">
                Registre pedidos sob encomenda com data de entrega e data combinada de pagamento,
                com status (Pendente, Atrasada, Paga) e disparo automático de cobrança no Zap.
              </p>
            </div>

            {/* Card 6: Cupons e Cartão Fidelidade */}
            <div className="bg-white dark:bg-slate-900 rounded-[32px] p-7 border border-slate-200/80 dark:border-white/10 shadow-sm hover:shadow-xl transition-all space-y-4 flex flex-col justify-between">
              <div className="space-y-3">
                <div className="w-11 h-11 rounded-2xl bg-purple-100 dark:bg-purple-950/60 text-purple-700 dark:text-purple-300 flex items-center justify-center">
                  <Tag className="w-5 h-5" />
                </div>
                <h3 className="font-display font-black uppercase text-2xl leading-tight text-slate-900 dark:text-white">
                  Cupons &amp; Cartão Fidelidade
                </h3>
                <p className="text-slate-600 dark:text-slate-300 text-sm leading-relaxed font-medium">
                  Crie cupons em % ou R$ com pedido mínimo e ative carimbos digitais pelo celular do
                  cliente (ex.: complete 10 pedidos e ganhe R$ 15 de desconto automático).
                </p>
              </div>
              <div className="flex items-center gap-2 text-[11px] font-extrabold text-amber-700 dark:text-amber-300 bg-amber-50 dark:bg-amber-950/50 border border-amber-200/70 dark:border-amber-800/60 rounded-xl px-3 py-2">
                <Award className="w-4 h-4 shrink-0" />
                <span>Fidelidade: 8/10 carimbos acumulados</span>
              </div>
            </div>

            {/* Card 7: Relatórios + Estoque Baixo */}
            <div className="bg-white dark:bg-slate-900 rounded-[32px] p-7 border border-slate-200/80 dark:border-white/10 shadow-sm hover:shadow-xl transition-all space-y-4 flex flex-col justify-between">
              <div className="space-y-3">
                <div className="w-11 h-11 rounded-2xl bg-rose-100 dark:bg-rose-950/60 text-rose-700 dark:text-rose-300 flex items-center justify-center">
                  <BarChart3 className="w-5 h-5" />
                </div>
                <h3 className="font-display font-black uppercase text-2xl leading-tight text-slate-900 dark:text-white">
                  Relatórios &amp; Estoque
                </h3>
                <p className="text-slate-600 dark:text-slate-300 text-sm leading-relaxed font-medium">
                  Gráfico de vendas dos últimos 7 dias, ranking de produtos e clientes, reposição
                  rápida (+5 / +10 un), baixa automática nas vendas e exportação em Excel (CSV).
                </p>
              </div>
              <div className="flex items-center gap-2 text-[11px] font-extrabold text-rose-700 dark:text-rose-300 bg-rose-50 dark:bg-rose-950/50 border border-rose-200/70 dark:border-rose-800/60 rounded-xl px-3 py-2">
                <AlertTriangle className="w-4 h-4 shrink-0" />
                <span>Alerta automático quando estoque ≤ 3 un</span>
              </div>
            </div>
          </div>
        </section>

        {/* ========================================================================= */}
        {/* 7. DOIS LADOS CONECTADOS: LOJISTA X CLIENTE                               */}
        {/* ========================================================================= */}
        <section className="grid grid-cols-1 md:grid-cols-2 gap-5">
          <div className="bg-[#0A0B0F] text-white rounded-[32px] p-7 sm:p-9 border border-white/10 shadow-xl space-y-5">
            <span className="inline-flex items-center text-[10px] font-black uppercase tracking-widest px-3 py-1.5 rounded-full bg-white/10 text-[#DDF550]">
              Painel do Lojista (/admin)
            </span>
            <h3 className="font-display font-black uppercase text-3xl sm:text-4xl leading-[0.95]">
              Gestão completa na palma da mão
            </h3>
            <ul className="space-y-3 text-sm text-white/80 font-medium">
              {[
                "Fila de pedidos ao vivo com avanço de etapa e aviso automático no WhatsApp",
                "Fiado completo, encomendas agendadas e régua automática de cobrança",
                "Copiloto IA no painel e via WhatsApp para lançar vendas e consultar dados",
                "Relatórios, ranking de produtos, cupons, fidelidade e estoque baixo",
              ].map((item) => (
                <li key={item} className="flex items-start gap-2.5">
                  <CheckCircle2 className="w-4 h-4 text-[#DDF550] shrink-0 mt-0.5" />
                  <span>{item}</span>
                </li>
              ))}
            </ul>
          </div>

          <div className="bg-white dark:bg-slate-900 rounded-[32px] p-7 sm:p-9 border border-emerald-300/60 dark:border-emerald-500/40 shadow-sm space-y-5">
            <span className="inline-flex items-center text-[10px] font-black uppercase tracking-widest px-3 py-1.5 rounded-full bg-emerald-600 text-white">
              Vitrine do Cliente (/sua-loja)
            </span>
            <h3 className="font-display font-black uppercase text-3xl sm:text-4xl leading-[0.95] text-slate-900 dark:text-white">
              Compra rápida, sem baixar aplicativo
            </h3>
            <ul className="space-y-3 text-sm text-slate-600 dark:text-slate-300 font-medium">
              {[
                "Visual editorial com cores dinâmicas, modo claro/escuro e cálculo de frete por CEP",
                "Vendedor IA que tira dúvidas de preços/entrega e monta a sacola na conversa",
                "Acompanhamento de pedido em tempo real + cartão fidelidade e cupons no checkout",
                "Confirmação instantânea no WhatsApp com botão “Copiar código Pix”",
              ].map((item) => (
                <li key={item} className="flex items-start gap-2.5">
                  <CheckCircle2 className="w-4 h-4 text-emerald-600 dark:text-[#DDF550] shrink-0 mt-0.5" />
                  <span>{item}</span>
                </li>
              ))}
            </ul>
          </div>
        </section>

        {/* ========================================================================= */}
        {/* 8. SIMULADOR DE GANHOS E RECUPERAÇÃO (TAXA PROGRESSIVA)                  */}
        {/* ========================================================================= */}
        <section
          id="simulador"
          className="scroll-mt-24 bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-white/10 rounded-[32px] sm:rounded-[40px] p-7 sm:p-12 shadow-sm space-y-8"
        >
          <div className="max-w-2xl">
            <span className="inline-flex items-center text-[10px] font-black uppercase tracking-widest text-emerald-700 dark:text-[#DDF550] bg-emerald-50 dark:bg-white/10 px-3 py-1 rounded-full border border-emerald-200/60 dark:border-white/15">
              Simulador Interativo
            </span>
            <h2 className="leading-[0.95] text-slate-900 dark:text-white mt-3">
              <span className="font-display font-black uppercase text-3xl sm:text-5xl tracking-tight">
                QUANTO O MEUFIADIM{" "}
              </span>
              <span className="font-editorial italic font-medium text-2xl sm:text-4xl text-slate-600 dark:text-slate-300">
                recupera pra você?
              </span>
            </h2>
            <p className="text-slate-500 dark:text-slate-400 text-sm sm:text-base mt-2 font-medium">
              Arraste a barra para indicar o quanto você costuma vender no fiado e vitrine por mês:
            </p>
          </div>

          <div className="space-y-5 max-w-3xl">
            <div className="flex flex-wrap items-baseline justify-between gap-2">
              <span className="text-sm font-bold text-slate-600 dark:text-slate-300">
                Volume médio de vendas / fiado por mês:
              </span>
              <span className="font-display font-black text-4xl sm:text-5xl text-emerald-600 dark:text-[#DDF550] leading-none">
                R$ {fiadoMensal.toLocaleString("pt-BR")}
              </span>
            </div>

            <input
              type="range"
              min="500"
              max="20000"
              step="250"
              value={fiadoMensal}
              onChange={(e) => setFiadoMensal(Number(e.target.value))}
              className="w-full h-3 bg-slate-200 dark:bg-slate-800 rounded-full appearance-none cursor-pointer accent-emerald-600 dark:accent-[#DDF550]"
            />

            <div className="flex justify-between text-xs text-slate-400 font-bold uppercase tracking-wider">
              <span>R$ 500/mês</span>
              <span>R$ 10.000/mês</span>
              <span>R$ 20.000/mês</span>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 pt-2">
            <div className="bg-emerald-50/80 dark:bg-emerald-950/40 border border-emerald-200/70 dark:border-emerald-800/60 rounded-[24px] p-5 space-y-1">
              <p className="text-[11px] text-emerald-800 dark:text-emerald-300 font-black uppercase tracking-wider">
                Recebimento Estimado
              </p>
              <p className="font-display font-black text-4xl text-emerald-700 dark:text-[#DDF550] leading-none pt-1">
                R$ {recuperacaoEstimada.toLocaleString("pt-BR")}
              </p>
              <p className="text-[11px] text-emerald-700/80 dark:text-emerald-300/80 pt-1">
                Régua automática + botão de Pix no Zap
              </p>
            </div>

            <div className="bg-[#F5F3EE] dark:bg-slate-950 border border-slate-200/70 dark:border-white/10 rounded-[24px] p-5 space-y-1">
              <p className="text-[11px] text-slate-600 dark:text-slate-400 font-black uppercase tracking-wider">
                Tempo Economizado
              </p>
              <p className="font-display font-black text-4xl text-slate-900 dark:text-white leading-none pt-1">
                ~{horasEconomizadas}h/mês
              </p>
              <p className="text-[11px] text-slate-500 dark:text-slate-400 pt-1">
                Sem cobrar um por um nem anotar em papel
              </p>
            </div>

            <div className="bg-[#F5F3EE] dark:bg-slate-950 border border-slate-200/70 dark:border-white/10 rounded-[24px] p-5 space-y-1">
              <p className="text-[11px] text-slate-600 dark:text-slate-400 font-black uppercase tracking-wider">
                {commissionInfo.hitCap
                  ? `Teto Máximo Aplicado`
                  : `Taxa Progressiva (${commissionInfo.rateLabel})`}
              </p>
              <p className="font-display font-black text-4xl text-slate-900 dark:text-white leading-none pt-1">
                R$ {taxaPlataforma.toLocaleString("pt-BR")}
              </p>
              <p className="text-[11px] text-slate-500 dark:text-slate-400 pt-1">
                {commissionInfo.hitCap
                  ? `Você bateu o teto de R$ ${MONTHLY_FEE_CAP}/mês — acima disso é grátis`
                  : `R$ 0 mensalidade • teto de R$ ${MONTHLY_FEE_CAP}/mês`}
              </p>
            </div>
          </div>
        </section>

        {/* ========================================================================= */}
        {/* 9. SEGMENTOS (Cards Coloridos Interativos)                                */}
        {/* ========================================================================= */}
        <section id="como-funciona" className="space-y-8">
          <div className="text-center max-w-2xl mx-auto space-y-3">
            <span className="inline-flex items-center text-[10px] font-black uppercase tracking-widest text-emerald-700 dark:text-[#DDF550] bg-emerald-50 dark:bg-white/10 px-3 py-1 rounded-full border border-emerald-200/60 dark:border-white/15">
              Feito para o seu negócio
            </span>
            <h2 className="leading-[0.95] text-slate-900 dark:text-white">
              <span className="font-display font-black uppercase text-3xl sm:text-5xl tracking-tight">
                QUEM MAIS SE{" "}
              </span>
              <span className="font-editorial italic font-medium text-2xl sm:text-4xl text-slate-600 dark:text-slate-300">
                beneficia?
              </span>
            </h2>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            {segmentos.map((s, idx) => {
              const isSelected = activeSegment === idx;
              return (
                <button
                  type="button"
                  key={s.title}
                  onClick={() => setActiveSegment(idx)}
                  style={
                    isSelected
                      ? {
                          background: isDark
                            ? s.palette.cardBgDark
                            : s.palette.cardBgLight,
                        }
                      : undefined
                  }
                  className={`text-left p-6 rounded-[28px] border transition-all duration-300 flex flex-col justify-between space-y-4 min-h-[220px] ${
                    isSelected
                      ? "text-white border-transparent shadow-xl -translate-y-1"
                      : "bg-white dark:bg-slate-900 border-slate-200/80 dark:border-white/10 hover:border-slate-300 dark:hover:border-white/25 hover:-translate-y-0.5"
                  }`}
                >
                  <div className="space-y-2.5">
                    <span
                      className={`inline-block text-[10px] font-black uppercase tracking-wider px-2.5 py-1 rounded-full ${
                        isSelected
                          ? "bg-white/20 text-white"
                          : "bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300"
                      }`}
                    >
                      {s.badge}
                    </span>
                    <h3
                      className={`font-display font-black uppercase text-2xl leading-tight ${
                        isSelected ? "text-white" : "text-slate-900 dark:text-white"
                      }`}
                    >
                      {s.title}
                    </h3>
                    <p
                      className={`text-xs leading-relaxed font-medium ${
                        isSelected ? "text-white/90" : "text-slate-500 dark:text-slate-400"
                      }`}
                    >
                      {s.desc}
                    </p>
                  </div>
                  <div
                    className={`pt-3 border-t flex items-center justify-between text-xs font-black ${
                      isSelected
                        ? "border-white/20 text-[#DDF550]"
                        : "border-slate-100 dark:border-white/10 text-emerald-600 dark:text-[#DDF550]"
                    }`}
                  >
                    <span>{s.metric}</span>
                    <ArrowRight className="w-4 h-4" />
                  </div>
                </button>
              );
            })}
          </div>
        </section>

        {/* ========================================================================= */}
        {/* 10. COMO FUNCIONA EM 3 PASSOS                                             */}
        {/* ========================================================================= */}
        <section className="bg-[#0A0B0F] text-white rounded-[32px] sm:rounded-[40px] p-8 sm:p-14 space-y-10 shadow-2xl border border-white/10">
          <div className="text-center max-w-xl mx-auto space-y-3">
            <h2 className="leading-[0.95]">
              <span className="font-display font-black uppercase text-3xl sm:text-5xl tracking-tight block">
                NO PILOTO AUTOMÁTICO
              </span>
              <span className="font-editorial italic font-medium text-2xl sm:text-3xl text-white/75">
                em apenas 3 passos.
              </span>
            </h2>
            <p className="text-white/60 text-sm sm:text-base font-medium">
              Você não precisa ser técnico. Em menos de 2 minutos sua vitrine, seu fiado e seu
              atendente IA já estão prontos.
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            <div className="space-y-4 bg-white/5 p-6 rounded-[26px] border border-white/10">
              <div className="w-11 h-11 rounded-2xl bg-[#DDF550] text-[#141A07] font-display font-black flex items-center justify-center text-2xl">
                1
              </div>
              <h3 className="font-display font-black uppercase text-2xl text-white">
                Crie sua Loja e Vitrine
              </h3>
              <p className="text-sm text-white/65 leading-relaxed">
                Cadastre sua loja, suba logo e produtos e receba na hora o link exclusivo{" "}
                <code suppressHydrationWarning className="text-[#DDF550]">
                  {typeof window !== "undefined"
                    ? window.location.host
                    : "meufiadimdigital.vercel.app"}
                  /sua-loja
                </code>
                .
              </p>
            </div>

            <div className="space-y-4 bg-white/5 p-6 rounded-[26px] border border-white/10">
              <div className="w-11 h-11 rounded-2xl bg-[#F472B6] text-[#1F0714] font-display font-black flex items-center justify-center text-2xl">
                2
              </div>
              <h3 className="font-display font-black uppercase text-2xl text-white">
                Venda, Encomende ou Anote
              </h3>
              <p className="text-sm text-white/65 leading-relaxed">
                Receba pedidos pela vitrine com frete por CEP, ative cupons/fidelidade e anote
                fiados ou encomendas direto pelo painel ou WhatsApp com IA.
              </p>
            </div>

            <div className="space-y-4 bg-white/5 p-6 rounded-[26px] border border-white/10">
              <div className="w-11 h-11 rounded-2xl bg-[#38BDF8] text-[#051824] font-display font-black flex items-center justify-center text-2xl">
                3
              </div>
              <h3 className="font-display font-black uppercase text-2xl text-white">
                Acompanhe e Receba no Pix
              </h3>
              <p className="text-sm text-white/65 leading-relaxed">
                Avance etapas do pedido ao vivo, acompanhe relatórios de lucro/estoque e deixe a
                régua automática cobrar no WhatsApp direto na sua chave Pix.
              </p>
            </div>
          </div>
        </section>

        {/* ========================================================================= */}
        {/* 11. PREÇO TRANSPARENTE (R$ 0 + TAXA PROGRESSIVA COM TETO)                 */}
        {/* ========================================================================= */}
        <section id="precos" className="scroll-mt-24 max-w-3xl mx-auto text-center space-y-8">
          <div className="space-y-3">
            <span className="inline-flex items-center text-[10px] font-black uppercase tracking-widest text-emerald-700 dark:text-[#DDF550] bg-emerald-50 dark:bg-white/10 px-3.5 py-1.5 rounded-full border border-emerald-200/80 dark:border-white/15">
              Preço Simples e Honesto
            </span>
            <h2 className="leading-[0.95] text-slate-900 dark:text-white">
              <span className="font-display font-black uppercase text-4xl sm:text-5xl tracking-tight block">
                SEM MENSALIDADE.
              </span>
              <span className="font-editorial italic font-medium text-2xl sm:text-4xl text-slate-600 dark:text-slate-300">
                só pague quando vender.
              </span>
            </h2>
          </div>

          <div
            className="relative overflow-hidden rounded-[36px] p-8 sm:p-11 text-white text-left shadow-2xl space-y-6"
            style={{
              background: isDark
                ? EDITORIAL_PALETTES[1].heroBgDark
                : EDITORIAL_PALETTES[1].heroBgLight,
            }}
          >
            <span
              className="pointer-events-none select-none absolute -top-6 -right-4 font-display font-black uppercase text-[10rem] leading-none"
              style={{ color: EDITORIAL_PALETTES[1].watermarkColor }}
            >
              R$0
            </span>

            <div className="relative z-10 flex flex-wrap items-center justify-between gap-3">
              <span className="text-[11px] font-black uppercase tracking-widest text-white/80">
                Acesso Completo Liberado
              </span>
              <span className="px-3 py-1 rounded-full bg-[#DDF550] text-[#141A07] text-[10px] font-black uppercase tracking-widest">
                Plano Único Completo
              </span>
            </div>

            <div className="relative z-10">
              <div className="flex items-baseline gap-2.5">
                <span className="font-display font-black text-7xl sm:text-8xl tracking-tight leading-none">
                  R$ 0
                </span>
                <span className="text-white/80 font-bold text-base sm:text-lg">
                  / mensalidade fixa
                </span>
              </div>
              <p className="text-sm text-[#DDF550] font-extrabold mt-2 flex items-center gap-2">
                <span className="w-2 h-2 rounded-full bg-[#DDF550] animate-pulse" />
                Taxa progressiva de 0% a 5% — nunca passa de R$ {MONTHLY_FEE_CAP}/mês
              </p>
            </div>

            <div className="relative z-10 grid sm:grid-cols-2 lg:grid-cols-4 gap-2.5 pt-2">
              {COMMISSION_TIERS.map((tier) => (
                <div
                  key={tier.id}
                  className="rounded-2xl bg-black/20 border border-white/15 p-3.5 flex flex-col justify-between"
                >
                  <p className="text-[10px] font-black uppercase tracking-wider text-white/75">
                    {tier.rangeLabel}
                  </p>
                  <p className="font-display font-black text-3xl text-[#DDF550] leading-none my-1.5">
                    {tier.rateLabel}
                  </p>
                  <p className="text-[11px] font-medium text-white/80">
                    {tier.note}
                  </p>
                </div>
              ))}
            </div>

            <div className="relative z-10 grid sm:grid-cols-2 gap-3.5 pt-5 border-t border-white/15 text-sm font-semibold text-white/95">
              {[
                "Vitrine virtual de luxo + área do cliente",
                "Cálculo de frete por CEP (ViaCEP) e bairros",
                "Rastreamento de pedido ao vivo + aviso Zap",
                "Vendedor IA 24h na vitrine e no WhatsApp",
                "Caderninho de fiado + Régua de cobrança 09h",
                "Encomendas agendadas com baixa integrada",
                "Cupons de desconto + Cartão Fidelidade",
                "Relatórios, alerta de estoque baixo e PWA",
              ].map((feat) => (
                <div key={feat} className="flex items-center gap-2.5">
                  <div className="w-5 h-5 rounded-full bg-[#DDF550] text-[#141A07] flex items-center justify-center shrink-0">
                    <Check className="w-3.5 h-3.5 stroke-[3]" />
                  </div>
                  <span>{feat}</span>
                </div>
              ))}
            </div>

            <div className="relative z-10 pt-2">
              <Link
                href="/login"
                className="group w-full inline-flex items-center justify-center gap-2.5 bg-[#DDF550] hover:brightness-95 text-[#141A07] py-4 px-6 rounded-full font-black text-sm uppercase tracking-wider shadow-xl shadow-black/25 hover:-translate-y-0.5 active:scale-[0.98] transition-all min-h-[54px]"
              >
                <span>Começar a usar de graça agora</span>
                <ArrowRight className="w-5 h-5 stroke-[2.75] transition-transform duration-200 group-hover:translate-x-1" />
              </Link>
            </div>
          </div>
        </section>

        {/* ========================================================================= */}
        {/* 12. FAQ ACCORDION                                                         */}
        {/* ========================================================================= */}
        <section id="faq" className="scroll-mt-24 max-w-3xl mx-auto space-y-8">
          <div className="text-center space-y-3">
            <span className="inline-flex items-center text-[10px] font-black uppercase tracking-widest text-emerald-700 dark:text-[#DDF550] bg-emerald-50 dark:bg-white/10 px-3.5 py-1.5 rounded-full border border-emerald-200/80 dark:border-white/15">
              Dúvidas Frequentes
            </span>
            <h2 className="leading-[0.95] text-slate-900 dark:text-white">
              <span className="font-display font-black uppercase text-3xl sm:text-5xl tracking-tight">
                PERGUNTAS{" "}
              </span>
              <span className="font-editorial italic font-medium text-2xl sm:text-4xl text-slate-600 dark:text-slate-300">
                e respostas.
              </span>
            </h2>
          </div>

          <div className="space-y-3">
            {faqs.map((faq, i) => {
              const isOpen = openFaq === i;
              return (
                <div
                  key={i}
                  className="bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-white/10 rounded-[24px] overflow-hidden shadow-xs hover:border-emerald-300 dark:hover:border-[#DDF550]/40 hover:shadow-md transition-all duration-200"
                >
                  <button
                    onClick={() => setOpenFaq(isOpen ? null : i)}
                    className="w-full p-5 text-left flex items-center justify-between gap-4 font-extrabold text-slate-900 dark:text-white hover:text-emerald-700 dark:hover:text-[#DDF550] transition"
                  >
                    <span>{faq.q}</span>
                    <ChevronDown
                      className={`w-5 h-5 text-slate-400 shrink-0 transition-transform duration-200 ${
                        isOpen ? "rotate-180 text-emerald-600 dark:text-[#DDF550]" : ""
                      }`}
                    />
                  </button>

                  <AnimatePresence>
                    {isOpen && (
                      <motion.div
                        initial={{ opacity: 0, height: 0 }}
                        animate={{ opacity: 1, height: "auto" }}
                        exit={{ opacity: 0, height: 0 }}
                        transition={{ duration: 0.2 }}
                        className="px-5 pb-5 text-sm text-slate-600 dark:text-slate-300 font-medium leading-relaxed border-t border-slate-100 dark:border-white/10 pt-3"
                      >
                        {faq.a}
                      </motion.div>
                    )}
                  </AnimatePresence>
                </div>
              );
            })}
          </div>
        </section>
      </main>

      {/* Mobile Sticky Quick Action Bar */}
      <div className="sm:hidden fixed bottom-3 inset-x-3 z-40">
        <div className="bg-[#0A0B0F]/95 backdrop-blur-xl border border-white/15 text-white px-4 py-3 rounded-full shadow-2xl shadow-black/40 flex items-center justify-between gap-3">
          <div className="flex items-center gap-2.5 min-w-0">
            <img src="/logo.png" alt="meufiadim" className="h-7 w-auto object-contain shrink-0" />
            <div className="min-w-0">
              <p className="text-xs font-black text-white truncate">meufiadim</p>
              <p className="text-[10px] text-[#DDF550] font-bold truncate">
                R$ 0 mensalidade • IA 24h
              </p>
            </div>
          </div>
          <Link
            href="/login"
            className="shrink-0 bg-[#DDF550] text-[#141A07] px-4 py-2 rounded-full font-black text-xs uppercase tracking-wider shadow-md active:scale-95 transition"
          >
            Criar Loja
          </Link>
        </div>
      </div>

      {/* Footer de Impacto (MEUFIADIM gigante colorido) */}
      <HomeImpactFooter />
    </div>
  );
}
