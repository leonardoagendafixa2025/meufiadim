"use client";

import { useEffect, useState, useMemo } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  Shield,
  Store,
  Users,
  Package,
  TrendingUp,
  Receipt,
  BadgePercent,
  MessageCircle,
  CheckCircle2,
  AlertCircle,
  RefreshCw,
  Smartphone,
  ExternalLink,
  Trash2,
  Search,
  Filter,
  Check,
  LogOut,
  Send,
  Clock,
  ArrowUpRight,
  Lock,
  Unlock,
  Settings,
  QrCode,
  Sparkles,
  Zap,
  Plus,
  Pencil,
  KeyRound,
  Copy,
  X,
  Mail,
  Eye,
  EyeOff,
  Megaphone,
  SendHorizontal,
  CheckCheck,
  Bold,
  Italic,
  History,
  CreditCard,
} from "lucide-react";
import { supabase } from "@/lib/supabase";
import { formatBRL } from "@/lib/whatsapp";
import { SuperAdminChargesTab } from "@/components/superadmin/SuperAdminChargesTab";

interface StoreMetrics {
  customersCount: number;
  productsCount: number;
  totalBalance: number;
  totalSales: number;
  totalCommission: number;
}

interface StoreItem {
  id: string;
  owner_id: string;
  owner_email?: string;
  name: string;
  slug: string;
  whatsapp: string;
  pix_key?: string | null;
  pix_city?: string | null;
  commission_rate: number;
  billing_cycle: "weekly" | "monthly";
  status: "active" | "blocked";
  admin_blocked?: boolean;
  financial_blocked?: boolean;
  created_at: string;
  metrics: StoreMetrics;
}

interface PlatformStats {
  totalStores: number;
  activeStores: number;
  blockedStores: number;
  totalCustomers: number;
  totalProducts: number;
  totalReceivable: number;
  totalSalesVolume: number;
  totalCommissionDue: number;
  totalCommissionPaid: number;
}

interface InvoiceItem {
  id: string;
  store_id: string;
  period_start: string;
  period_end: string;
  total_sales: number;
  commission_due: number;
  status: "open" | "pending_review" | "paid" | "overdue";
  pix_txid?: string | null;
  paid_at?: string | null;
  created_at: string;
  stores?: {
    name: string;
    slug: string;
  };
}

interface CampaignHistoryItem {
  id: string;
  title: string;
  target: "all" | "active" | "blocked" | "test";
  target_label: string;
  message_preview: string;
  full_message?: string;
  total_target: number;
  sent_count: number;
  failed_count: number;
  created_at: string;
}

function renderFormattedWhatsapp(text: string) {
  if (!text) return null;
  const lines = text.split("\n");
  return (
    <div className="space-y-1 text-slate-800 text-[13px] sm:text-sm whitespace-pre-wrap leading-relaxed break-words">
      {lines.map((line, lIdx) => {
        if (!line.trim()) {
          return <div key={lIdx} className="h-2" />;
        }
        const parts = line.split(/(\*[^*]+\*|_[^_]+_|~[^~]+~)/g);
        return (
          <p key={lIdx} className="m-0">
            {parts.map((part, pIdx) => {
              if (part.startsWith("*") && part.endsWith("*") && part.length > 2) {
                return (
                  <strong key={pIdx} className="font-extrabold text-slate-900">
                    {part.slice(1, -1)}
                  </strong>
                );
              }
              if (part.startsWith("_") && part.endsWith("_") && part.length > 2) {
                return (
                  <em key={pIdx} className="italic text-slate-700">
                    {part.slice(1, -1)}
                  </em>
                );
              }
              if (part.startsWith("~") && part.endsWith("~") && part.length > 2) {
                return (
                  <s key={pIdx} className="line-through text-slate-400">
                    {part.slice(1, -1)}
                  </s>
                );
              }
              return part;
            })}
          </p>
        );
      })}
    </div>
  );
}

export default function SuperAdminPage() {
  const router = useRouter();

  // Estados principais
  const [loading, setLoading] = useState(true);
  const [authorized, setAuthorized] = useState(false);
  const [currentEmail, setCurrentEmail] = useState<string | null>(null);

  // Dados da plataforma
  const [stats, setStats] = useState<PlatformStats | null>(null);
  const [stores, setStores] = useState<StoreItem[]>([]);
  const [invoices, setInvoices] = useState<InvoiceItem[]>([]);
  const [campaignsHistory, setCampaignsHistory] = useState<CampaignHistoryItem[]>([]);

  // Abas
  const [activeTab, setActiveTab] = useState<
    "overview" | "stores" | "campaigns" | "whatsapp" | "invoices" | "charges"
  >("stores");

  // Filtros de Lojas
  const [searchQuery, setSearchQuery] = useState("");
  const [statusFilter, setStatusFilter] = useState<"all" | "active" | "blocked">("all");

  // Ações em Lojas
  const [savingStoreId, setSavingStoreId] = useState<string | null>(null);
  const [deleteConfirmStore, setDeleteConfirmStore] = useState<StoreItem | null>(null);
  const [deleting, setDeleting] = useState(false);
  const [unblockChoiceModal, setUnblockChoiceModal] = useState<{
    storeId: string;
    storeName: string;
    pendingCount: number;
    pendingTotalCents: number;
    extraPatch?: Record<string, any>;
  } | null>(null);
  const [unblockingMode, setUnblockingMode] = useState<string | null>(null);

  // Modal: Cadastrar Nova Loja
  const [showCreateModal, setShowCreateModal] = useState(false);
  const [creatingStore, setCreatingStore] = useState(false);
  const [createName, setCreateName] = useState("");
  const [createSlug, setCreateSlug] = useState("");
  const [createEmail, setCreateEmail] = useState("");
  const [createPassword, setCreatePassword] = useState("");
  const [createWhatsapp, setCreateWhatsapp] = useState("");
  const [createPixKey, setCreatePixKey] = useState("");
  const [createPixCity, setCreatePixCity] = useState("BRASILIA");
  const [createCommission, setCreateCommission] = useState("5.0");
  const [createCycle, setCreateCycle] = useState<"weekly" | "monthly">("weekly");
  const [showPassword, setShowPassword] = useState(false);
  const [createdCredentials, setCreatedCredentials] = useState<{
    storeName: string;
    email: string;
    password: string;
    slug: string;
    loginUrl: string;
  } | null>(null);
  const [copiedCredentials, setCopiedCredentials] = useState(false);

  // Modal: Editar Loja Completa
  const [editingStore, setEditingStore] = useState<StoreItem | null>(null);
  const [editName, setEditName] = useState("");
  const [editSlug, setEditSlug] = useState("");
  const [editWhatsapp, setEditWhatsapp] = useState("");
  const [editPixKey, setEditPixKey] = useState("");
  const [editPixCity, setEditPixCity] = useState("");
  const [editCommission, setEditCommission] = useState("");
  const [editCycle, setEditCycle] = useState<"weekly" | "monthly">("weekly");
  const [editStatus, setEditStatus] = useState<"active" | "blocked">("active");
  const [savingEdit, setSavingEdit] = useState(false);

  // Modal: Redefinir Senha do Lojista
  const [resetPasswordStore, setResetPasswordStore] = useState<StoreItem | null>(null);
  const [newPassword, setNewPassword] = useState("");
  const [resettingPassword, setResettingPassword] = useState(false);
  const [passwordResetSuccess, setPasswordResetSuccess] = useState<string | null>(null);

  // WhatsApp Central (Serviço Oficial)
  const [zapConnected, setZapConnected] = useState(false);
  const [zapQR, setZapQR] = useState<string | null>(null);
  const [zapLoading, setZapLoading] = useState(false);
  const [zapConfigured, setZapConfigured] = useState(true);
  const [zapError, setZapError] = useState<string | null>(null);
  const [disconnectingZap, setDisconnectingZap] = useState(false);

  // Teste de Disparo WhatsApp
  const [testPhone, setTestPhone] = useState("");
  const [sendingTest, setSendingTest] = useState(false);
  const [testResult, setTestResult] = useState<{
    ok: boolean;
    msg: string;
  } | null>(null);

  // Toast Notificação
  const [toastMsg, setToastMsg] = useState<{
    type: "success" | "error";
    text: string;
  } | null>(null);

  // Configurações de Recebimento Pix do SuperAdmin
  const [adminPixKey, setAdminPixKey] = useState("");
  const [adminPixName, setAdminPixName] = useState("MeuFiadim Plataforma");
  const [adminPixCity, setAdminPixCity] = useState("BRASILIA");
  const [adminWhatsapp, setAdminWhatsapp] = useState("");
  const [savingAdminSettings, setSavingAdminSettings] = useState(false);
  const [chargingCommissionStoreId, setChargingCommissionStoreId] = useState<string | null>(null);

  // Campanhas & Comunicados para Lojistas
  const [campaignTarget, setCampaignTarget] = useState<
    "all" | "active" | "blocked" | "selected" | "test"
  >("all");
  const [selectedCampaignStoreIds, setSelectedCampaignStoreIds] = useState<string[]>([]);
  const [campaignStoreSearch, setCampaignStoreSearch] = useState("");
  const [campaignTitle, setCampaignTitle] = useState("");
  const [campaignMessage, setCampaignMessage] = useState("");
  const [campaignTestPhone, setCampaignTestPhone] = useState("");
  const [sendingCampaign, setSendingCampaign] = useState(false);
  const [sendingTestCampaign, setSendingTestCampaign] = useState(false);
  const [campaignConfirmOpen, setCampaignConfirmOpen] = useState(false);
  const [campaignResult, setCampaignResult] = useState<{
    ok: boolean;
    sentCount?: number;
    failedCount?: number;
    totalTarget?: number;
    msg?: string;
  } | null>(null);
  const [selectedTemplateId, setSelectedTemplateId] = useState<string | null>(null);
  const [customTemplates, setCustomTemplates] = useState<
    { id: string; tag: string; title: string; message: string; isCustom?: boolean }[]
  >([]);
  const [showTemplateModal, setShowTemplateModal] = useState(false);
  const [editingTemplateId, setEditingTemplateId] = useState<string | null>(null);
  const [tplTag, setTplTag] = useState("");
  const [tplTitle, setTplTitle] = useState("");
  const [tplMessage, setTplMessage] = useState("");
  const [savingTemplate, setSavingTemplate] = useState(false);

  // Modelos Prontos de Comunicação
  const CAMPAIGN_TEMPLATES = useMemo(
    () => [
      {
        id: "score_e_combos_novidade",
        tag: "Novidade",
        title: "Novo: Score/Limite de Fiado e Kits/Combos",
        message: `Olá, equipe da *{nome_loja}*! 🚀✨\n\nAcabamos de liberar duas novidades poderosas no *MeuFiadim* para você *vender mais* e *evitar calote*:\n\n🛡️ *Score & Trava Automática de Limite no Fiado*\n• Cada cliente agora tem *Score de Crédito (0 a 1000)* calculado automaticamente.\n• Defina e ajuste o limite de cada cliente em 1 clique.\n• Se estourar o limite (ou tiver dívida vencida), a vitrine *trava o Fiado sozinha* e libera Pix, Cartão ou Dinheiro.\n👉 Configure na aba *Fiado → Score & Trava Automática*.\n\n🎁 *Kits & Combos com Desconto Automático*\n• Monte combos (ex.: *Combo Família*) com desconto em %, R$ ou preço fechado.\n• Aparece em destaque na sua vitrine e aplica o desconto *automaticamente* na sacola, dando baixa no estoque de cada item.\n👉 Crie seu primeiro kit na aba *Promoções*.\n\nConfira sua vitrine atualizada:\n👉 {link_loja}`,
      },
      {
        id: "infinitetag_novidades",
        tag: "Super Novidade",
        title: "Novo: InfiniteTag, Horários e Equipe",
        message: `Olá, equipe da *{nome_loja}*! 🚀✨\n\nO *MeuFiadim* acabou de liberar grandes novidades para turbinar suas vendas e facilitar seu dia a dia:\n\n💳 *Sua própria InfiniteTag (Opcional)*\nReceba pedidos e fiado direto na sua conta *InfinitePay* (Pix e Cartão). Ative na aba *Fatura → Pagamentos*.\n\n⏰ *Horário Automático de Funcionamento*\nDefina horários por dia, intervalos e folgas/feriados. A loja abre e fecha sozinha!\n\n👥 *Acesso de Funcionários (Equipe)*\nCadastre sua equipe para avançar pedidos e atualizar estoque, sem liberar relatórios, Pix ou configurações.\n\n📍 *Busca de Lojas por CEP na Home*\nAtive *"Aparecer na lista de lojas"* na aba *Frete* para clientes perto de você encontrarem sua loja.\n\n🛍️ *Meu Fiado & Pedir de Novo*\nSeus clientes agora acompanham o fiado com Pix parcial e repetem pedidos anteriores em 1 toque!\n\nAcesse seu painel e confira:\n👉 {link_loja}`,
      },
      {
        id: "novidade",
        tag: "Atualização",
        title: "Novidades na Plataforma",
        message: `Olá, equipe da *{nome_loja}*! 👋\n\nTemos novidades na plataforma *MeuFiadim* para deixar a gestão do seu fiado ainda mais rápida e segura!\n\n✨ Acesse seu painel agora mesmo para conferir:\n👉 {link_loja}\n\nQualquer dúvida, estamos sempre à disposição no suporte. Boas vendas!`,
      },
      {
        id: "dica_vendas",
        tag: "Dica de Ouro",
        title: "Dica: Aumente suas Vendas",
        message: `Olá, *{nome_loja}*! 💡\n\nSabia que os lojistas parceiros do *MeuFiadim* que compartilham o link da loja pelo WhatsApp vendem até 3x mais fiado e recebem em dia?\n\n📲 Divulgue seu link exclusivo para seus clientes:\n👉 {link_loja}\n\nMantenha seu fiado organizado e sem dor de cabeça!`,
      },
      {
        id: "fechamento_ciclo",
        tag: "Financeiro",
        title: "Lembrete de Ciclo / Comissão",
        message: `Olá, gestor(a) da *{nome_loja}*! 💳\n\nPassando para lembrar que o ciclo de comissão ({comissao}) da sua loja está em andamento na plataforma *MeuFiadim*.\n\nVocê pode consultar seu extrato de vendas e cobranças a qualquer momento pelo seu painel administrativo.\n\nObrigado por ser nosso parceiro!`,
      },
      {
        id: "comunicado_oficial",
        tag: "Comunicado",
        title: "Comunicado Oficial",
        message: `Aviso Importante para *{nome_loja}* 📢\n\nNossa infraestrutura oficial está operando normalmente com máxima velocidade no disparo de cobranças com Pix Copia e Cola.\n\nSeu painel continua ativo e pronto para registrar novas vendas no fiado.\n\nEquipe MeuFiadim.`,
      },
      {
        id: "incentivo_meta",
        tag: "Incentivo",
        title: "Campanha de Fidelização",
        message: `Atenção, *{nome_loja}*! 🚀\n\nOrganize suas contas a receber neste mês e comprove a praticidade de ter todo o fiado sob controle com cobranças automáticas no WhatsApp.\n\nAcesse seu painel agora:\n👉 {link_loja}`,
      },
      {
        id: "encomendas_novo",
        tag: "Encomendas",
        title: "Novo: Encomendas Programadas",
        message: `Novidade na *{nome_loja}*! 📦✨\n\nAgora o *MeuFiadim* tem o módulo completo de *Encomendas com Pagamento Programado*! Registre pedidos antecipados com data combinada de acerto e o robô cobra o cliente automaticamente no dia.\n\nAcesse seu painel e experimente na aba *Encomendas*!`,
      },
      {
        id: "infinitepay_aviso",
        tag: "InfinitePay",
        title: "Pagamento via InfinitePay",
        message: `Olá, *{nome_loja}*! 🔒\n\nPara sua comodidade e segurança, suas cobranças administrativas agora contam com pagamento integrado via *InfinitePay (Pix ou Cartão)* com confirmação e liberação automática em segundos direto no seu painel!\n\nQualquer dúvida, conte com o nosso suporte.`,
      },
      {
        id: "reativacao_bloqueada",
        tag: "Reativação",
        title: "Regularizar Loja Pausada",
        message: `Olá, equipe da *{nome_loja}*! ⚠️\n\nNotamos uma pendência financeira em aberto que pausou temporariamente o seu painel e vitrine.\n\nPara reativar na hora com Pix ou Cartão, acesse seu painel admin e clique em *PAGAR AGORA* na aba *Cobranças*. Assim que confirmar, sua loja volta ao ar automaticamente!`,
      },
    ],
    []
  );

  const allTemplates = useMemo(
    () => [
      ...CAMPAIGN_TEMPLATES.map((t) => ({ ...t, isCustom: false })),
      ...customTemplates.map((t) => ({ ...t, isCustom: true })),
    ],
    [CAMPAIGN_TEMPLATES, customTemplates]
  );

  // Loja de exemplo para a prévia em tempo real
  const previewStore = useMemo(() => {
    if (campaignTarget === "selected" && selectedCampaignStoreIds.length > 0) {
      const picked = stores.find((s) => s.id === selectedCampaignStoreIds[0]);
      if (picked) return picked;
    }
    if (stores && stores.length > 0) {
      return stores[0];
    }
    return {
      name: "Sua Loja Modelo",
      slug: "loja-modelo",
      commission_rate: 8,
      whatsapp: adminWhatsapp || "31999999999",
    };
  }, [stores, adminWhatsapp, campaignTarget, selectedCampaignStoreIds]);

  // Mensagem interpolada para exibição no WhatsApp Mockup
  const previewRenderedText = useMemo(() => {
    if (!campaignMessage) {
      return "Olá, *{nome_loja}*!\n\nEscreva sua mensagem aqui ou selecione um modelo pronto para ver a prévia ao vivo em tempo real.";
    }
    return campaignMessage
      .replace(/{nome_loja}/gi, previewStore.name || "Sua Loja")
      .replace(/{slug}/gi, previewStore.slug || "loja-modelo")
      .replace(/{comissao}/gi, `${previewStore.commission_rate ?? 5}%`)
      .replace(/{whatsapp}/gi, previewStore.whatsapp || "")
      .replace(
        /{link_loja}/gi,
        `${typeof window !== "undefined" ? window.location.origin : "https://meufiadimdigital.vercel.app"}/${previewStore.slug || ""}`
      );
  }, [campaignMessage, previewStore]);

  // Contagem de lojas atingidas pelo público
  const targetStoreCount = useMemo(() => {
    if (campaignTarget === "test") return 1;
    if (campaignTarget === "active") {
      return stores.filter((s) => s.status === "active" && s.whatsapp).length;
    }
    if (campaignTarget === "blocked") {
      return stores.filter((s) => s.status === "blocked" && s.whatsapp).length;
    }
    if (campaignTarget === "selected") {
      return stores.filter((s) => selectedCampaignStoreIds.includes(s.id) && s.whatsapp).length;
    }
    return stores.filter((s) => s.whatsapp).length;
  }, [campaignTarget, stores, selectedCampaignStoreIds]);

  const filteredCampaignStores = useMemo(() => {
    const q = campaignStoreSearch.trim().toLowerCase();
    if (!q) return stores;
    return stores.filter(
      (s) =>
        (s.name || "").toLowerCase().includes(q) ||
        (s.slug || "").toLowerCase().includes(q) ||
        (s.whatsapp || "").includes(q)
    );
  }, [stores, campaignStoreSearch]);

  function toggleCampaignStore(storeId: string) {
    setSelectedCampaignStoreIds((prev) =>
      prev.includes(storeId) ? prev.filter((id) => id !== storeId) : [...prev, storeId]
    );
  }

  function insertTag(tag: string) {
    setCampaignMessage((prev) => `${prev}${prev ? " " : ""}${tag}`);
  }

  function insertFormatting(prefix: string, suffix: string = prefix) {
    setCampaignMessage((prev) => `${prev}${prefix}texto${suffix}`);
  }

  function applyTemplate(tpl: { id: string; tag: string; title: string; message: string }) {
    setSelectedTemplateId(tpl.id);
    setCampaignTitle(tpl.title);
    setCampaignMessage(tpl.message);
    showToast(`Modelo "${tpl.title}" aplicado com sucesso!`);
  }

  function openNewTemplateModal(prefillFromEditor = false) {
    setEditingTemplateId(null);
    setTplTag("Personalizado");
    setTplTitle(prefillFromEditor ? campaignTitle : "");
    setTplMessage(prefillFromEditor ? campaignMessage : "");
    setShowTemplateModal(true);
  }

  function openEditTemplateModal(tpl: { id: string; tag: string; title: string; message: string }) {
    setEditingTemplateId(tpl.id);
    setTplTag(tpl.tag);
    setTplTitle(tpl.title);
    setTplMessage(tpl.message);
    setShowTemplateModal(true);
  }

  async function persistCustomTemplates(
    nextList: { id: string; tag: string; title: string; message: string }[]
  ) {
    const token = await getAccessToken();
    if (!token) throw new Error("Sessão expirada.");
    const res = await fetch("/api/superadmin/settings", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${token}`,
      },
      body: JSON.stringify({
        custom_campaign_templates: nextList,
      }),
    });
    const data = await res.json();
    if (!res.ok) throw new Error(data.error || "Erro ao salvar modelos.");
    setCustomTemplates(data.customTemplates || nextList);
  }

  async function handleSaveCustomTemplate(e: React.FormEvent) {
    e.preventDefault();
    if (!tplTitle.trim() || !tplMessage.trim()) {
      showToast("Preencha o título e o texto do modelo.", "error");
      return;
    }

    try {
      setSavingTemplate(true);
      const tagClean = tplTag.trim() || "Personalizado";
      let nextList = [...customTemplates];

      if (editingTemplateId) {
        nextList = nextList.map((t) =>
          t.id === editingTemplateId
            ? { ...t, tag: tagClean, title: tplTitle.trim(), message: tplMessage }
            : t
        );
      } else {
        nextList.push({
          id: `custom_${Date.now()}`,
          tag: tagClean,
          title: tplTitle.trim(),
          message: tplMessage,
        });
      }

      await persistCustomTemplates(nextList);
      setShowTemplateModal(false);
      showToast(editingTemplateId ? "Modelo atualizado com sucesso!" : "Novo modelo criado e salvo!");
    } catch (err: any) {
      showToast(err.message, "error");
    } finally {
      setSavingTemplate(false);
    }
  }

  async function handleDeleteCustomTemplate(id: string) {
    if (!confirm("Excluir este modelo personalizado?")) return;
    try {
      const nextList = customTemplates.filter((t) => t.id !== id);
      await persistCustomTemplates(nextList);
      if (selectedTemplateId === id) setSelectedTemplateId(null);
      showToast("Modelo removido com sucesso.");
    } catch (err: any) {
      showToast(err.message, "error");
    }
  }

  async function handleSendTestCampaign() {
    const phone = (campaignTestPhone.trim() || adminWhatsapp.trim()).replace(/\D/g, "");
    if (!phone || phone.length < 10) {
      showToast("Informe seu número de WhatsApp com DDD para o teste.", "error");
      return;
    }
    if (!campaignMessage.trim()) {
      showToast("Escreva a mensagem do comunicado antes de testar.", "error");
      return;
    }

    try {
      setSendingTestCampaign(true);
      const token = await getAccessToken();
      if (!token) return;

      const res = await fetch("/api/superadmin/campaigns/send", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({
          target: "test",
          title: campaignTitle || "Teste de Campanha",
          message: campaignMessage,
          testPhone: phone,
        }),
      });

      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        throw new Error(data.error || "Falha ao enviar mensagem de teste.");
      }

      showToast("Mensagem de teste enviada com sucesso para seu WhatsApp!");
    } catch (err: any) {
      showToast(err.message, "error");
    } finally {
      setSendingTestCampaign(false);
    }
  }

  async function handleDispatchCampaign() {
    if (!campaignMessage.trim()) {
      showToast("Escreva a mensagem do comunicado antes de disparar.", "error");
      return;
    }
    if (campaignTarget === "selected" && selectedCampaignStoreIds.length === 0) {
      showToast("Selecione pelo menos uma loja para enviar a campanha.", "error");
      return;
    }
    if (targetStoreCount === 0) {
      showToast("Nenhum lojista encontrado para o público selecionado.", "error");
      return;
    }

    try {
      setSendingCampaign(true);
      const token = await getAccessToken();
      if (!token) return;

      const res = await fetch("/api/superadmin/campaigns/send", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({
          target: campaignTarget,
          storeIds: campaignTarget === "selected" ? selectedCampaignStoreIds : undefined,
          title: campaignTitle || "Comunicado Oficial",
          message: campaignMessage,
        }),
      });

      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        throw new Error(data.error || "Falha ao disparar campanha.");
      }

      setCampaignResult({
        ok: true,
        sentCount: data.sentCount,
        failedCount: data.failedCount,
        totalTarget: data.totalTarget,
        msg: `Campanha entregue com sucesso para ${data.sentCount} de ${data.totalTarget} lojista(s)!`,
      });

      if (data.campaign) {
        setCampaignsHistory((prev) => [data.campaign, ...prev]);
      }

      setCampaignConfirmOpen(false);
      showToast(`Campanha disparada! (${data.sentCount} entregues com sucesso)`);
    } catch (err: any) {
      showToast(err.message, "error");
    } finally {
      setSendingCampaign(false);
    }
  }

  useEffect(() => {
    initDashboard();
  }, []);

  // Polling automático e inteligente da conexão do WhatsApp
  useEffect(() => {
    if (!authorized || activeTab !== "whatsapp") return;

    // Se não tiver QR code e não estiver conectado, faz uma busca imediata
    if (!zapConnected && !zapQR) {
      fetchZapStatus(false);
    }

    // Intervalo de verificação: a cada 3.5s se aguardando conexão/QR, ou a cada 25s se já conectado
    const intervalTime = zapConnected ? 25000 : 3500;
    const timer = setInterval(() => {
      fetchZapStatus(false);
    }, intervalTime);

    return () => clearInterval(timer);
  }, [authorized, activeTab, zapConnected, zapQR]);

  function showToast(text: string, type: "success" | "error" = "success") {
    setToastMsg({ type, text });
    setTimeout(() => setToastMsg(null), 3500);
  }

  async function getAccessToken() {
    const {
      data: { session },
    } = await supabase.auth.getSession();
    return session?.access_token || null;
  }

  async function initDashboard() {
    try {
      const {
        data: { user },
      } = await supabase.auth.getUser();

      if (!user) {
        setLoading(false);
        return;
      }

      setCurrentEmail(user.email || null);

      const email = (user.email || "").toLowerCase().trim();
      const superAdmins = [
        "toyesterdayagencia@gmail.com",
        (process.env.NEXT_PUBLIC_SUPERADMIN_EMAIL || "").toLowerCase().trim(),
      ].filter(Boolean);

      if (!superAdmins.includes(email)) {
        setLoading(false);
        return;
      }

      setAuthorized(true);
      await Promise.all([loadPlatformData(), fetchZapStatus()]);
    } catch (err: any) {
      showToast(err.message || "Erro ao inicializar", "error");
    } finally {
      setLoading(false);
    }
  }

  async function loadPlatformData() {
    try {
      const token = await getAccessToken();
      if (!token) return;

      const res = await fetch("/api/superadmin/data", {
        headers: {
          Authorization: `Bearer ${token}`,
        },
      });

      if (!res.ok) {
        const err = await res.json().catch(() => ({}));
        throw new Error(err.error || "Erro ao carregar dados da plataforma.");
      }

      const data = await res.json();
      setStats(data.stats);
      setStores(data.stores);
      setInvoices(data.invoices);
      if (data.campaigns && Array.isArray(data.campaigns)) {
        setCampaignsHistory(data.campaigns);
      }
      if (data.customTemplates && Array.isArray(data.customTemplates)) {
        setCustomTemplates(data.customTemplates);
      }
      if (data.settings) {
        setAdminPixKey(data.settings.pix_key || "");
        setAdminPixName(data.settings.pix_name || "MeuFiadim Plataforma");
        setAdminPixCity(data.settings.pix_city || "BRASILIA");
        setAdminWhatsapp(data.settings.whatsapp || "");
        setCampaignTestPhone((prev) => prev || data.settings.whatsapp || "");
      }
    } catch (err: any) {
      showToast(err.message, "error");
    }
  }

  async function handleSaveAdminSettings(e: React.FormEvent) {
    e.preventDefault();
    if (!adminPixKey.trim()) {
      showToast("Informe a sua Chave Pix oficial.", "error");
      return;
    }

    try {
      setSavingAdminSettings(true);
      const token = await getAccessToken();
      if (!token) throw new Error("Sessão expirada.");

      const res = await fetch("/api/superadmin/settings", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({
          pix_key: adminPixKey.trim(),
          pix_name: adminPixName.trim() || "MeuFiadim Plataforma",
          pix_city: adminPixCity.trim() || "BRASILIA",
          whatsapp: adminWhatsapp.trim(),
        }),
      });

      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Erro ao salvar configurações Pix.");

      showToast("Chave Pix oficial da plataforma atualizada com sucesso!");
    } catch (err: any) {
      showToast(err.message, "error");
    } finally {
      setSavingAdminSettings(false);
    }
  }

  async function handleChargeCommissionInfinitePay(storeItem: StoreItem) {
    const commissionVal = Number(storeItem.metrics?.totalCommission || 0);
    if (commissionVal < 1) {
      showToast("O valor mínimo para gerar cobrança na InfinitePay é R$ 1,00.", "error");
      return;
    }

    const ok = confirm(
      `Confirmar cobrança de comissão via InfinitePay?\n\n` +
        `Lojista: ${storeItem.name}\n` +
        `Comissão acumulada (${storeItem.commission_rate}%): ${formatBRL(commissionVal)}\n\n` +
        `⚠️ O acesso operacional da loja será bloqueado automaticamente até a confirmação oficial do pagamento na InfinitePay.`
    );
    if (!ok) return;

    try {
      setChargingCommissionStoreId(storeItem.id);
      const token = await getAccessToken();
      if (!token) throw new Error("Sessão expirada.");

      const res = await fetch("/api/superadmin/charges", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({
          merchantId: storeItem.id,
          amountCents: Math.round(commissionVal * 100),
          description: `Comissão sobre vendas (${storeItem.commission_rate}%) — ${storeItem.name}`,
          reason: `Cobrança oficial de comissão acumulada sobre ${formatBRL(storeItem.metrics?.totalSales || 0)} em vendas`,
          generateCheckout: true,
        }),
      });

      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Erro ao gerar cobrança InfinitePay.");

      showToast(
        data.checkoutError
          ? `Cobrança criada e loja bloqueada! Aviso no link: ${data.checkoutError}`
          : `Cobrança de ${formatBRL(commissionVal)} gerada na InfinitePay! Loja bloqueada até o pagamento.`,
        data.checkoutError ? "error" : "success"
      );

      await loadPlatformData();
      setActiveTab("charges");
    } catch (err: any) {
      showToast(err.message, "error");
    } finally {
      setChargingCommissionStoreId(null);
    }
  }

  async function fetchZapStatus(showLoading = true) {
    try {
      if (showLoading) setZapLoading(true);
      setZapError(null);

      let data: any = null;

      // 1. Tenta buscar pela API Route interna
      try {
        const res = await fetch("/api/zap/qr", { cache: "no-store" });
        if (res.ok) {
          data = await res.json();
        }
      } catch (proxyErr) {
        console.warn("Proxy interno falhou:", proxyErr);
      }

      // 2. Se a rota interna não trouxe QR nem conexão, consulta diretamente o robô em nuvem do navegador
      if (!data || (!data.qrDataUrl && !data.connected)) {
        try {
          const directRes = await fetch("https://meufiadim-production.up.railway.app/api/qr-json", {
            headers: { "x-api-key": "minha-chave-secreta-meufiadim" },
            cache: "no-store",
          });
          if (directRes.ok) {
            const directData = await directRes.json();
            if (directData.qrDataUrl || directData.connected) {
              data = {
                configured: true,
                connected: !!directData.connected,
                qrDataUrl: directData.qrDataUrl || null,
              };
            }
          }
        } catch (directErr) {
          console.warn("Consulta direta também falhou:", directErr);
        }
      }

      if (!data) {
        setZapError("Não foi possível alcançar o serviço de mensagens. O robô está inicializando.");
        return;
      }

      if (!data.configured) {
        setZapConfigured(false);
        setZapConnected(false);
        setZapQR(null);
        return;
      }

      setZapConfigured(true);
      const wasConnected = zapConnected;
      const nowConnected = !!data.connected;

      setZapConnected(nowConnected);
      setZapQR(data.qrDataUrl || null);

      if (!wasConnected && nowConnected) {
        showToast("WhatsApp conectado com sucesso! O robô já está ativo.");
      }

      if (data.error && !data.connected && !data.qrDataUrl) {
        setZapError(data.error);
      } else {
        setZapError(null);
      }
    } catch {
      setZapError("Serviço de WhatsApp temporariamente inacessível.");
    } finally {
      if (showLoading) setZapLoading(false);
    }
  }

  async function handleDisconnectZap() {
    if (
      !confirm(
        "Atenção: Desconectar o WhatsApp central vai interromper os disparos automáticos de cobrança de todas as lojas até que você reconecte. Deseja continuar?"
      )
    ) {
      return;
    }

    try {
      setDisconnectingZap(true);
      let res = await fetch("/api/zap/disconnect", { method: "POST" });
      if (!res.ok) {
        res = await fetch("https://meufiadim-production.up.railway.app/api/disconnect", {
          method: "POST",
          headers: { "x-api-key": "minha-chave-secreta-meufiadim" },
        });
      }
      setZapConnected(false);
      setZapQR(null);
      showToast("WhatsApp desconectado com sucesso!");
      setTimeout(() => fetchZapStatus(true), 2000);
    } catch (err: any) {
      showToast(err.message, "error");
    } finally {
      setDisconnectingZap(false);
    }
  }

  async function handleSendTestMessage(e: React.FormEvent) {
    e.preventDefault();
    if (!testPhone.trim()) return;

    try {
      setSendingTest(true);
      setTestResult(null);

      const token = await getAccessToken();
      if (!token) return;

      const res = await fetch("/api/superadmin/zap/test", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({ phone: testPhone.trim() }),
      });

      const data = await res.json();

      if (!res.ok) {
        throw new Error(data.error || "Erro ao enviar teste.");
      }

      setTestResult({
        ok: true,
        msg: `Mensagem enviada com sucesso para ${testPhone}! Verifique seu WhatsApp.`,
      });
      showToast("Mensagem de teste entregue!");
      setTestPhone("");
    } catch (err: any) {
      setTestResult({
        ok: false,
        msg: err.message || "Falha no envio de teste.",
      });
      showToast(err.message, "error");
    } finally {
      setSendingTest(false);
    }
  }

  function generateRandomPassword() {
    const chars = "ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnpqrstuvwxyz23456789";
    let pass = "";
    for (let i = 0; i < 8; i++) {
      pass += chars.charAt(Math.floor(Math.random() * chars.length));
    }
    return `Fiad@${pass}`;
  }

  function handleOpenCreateModal() {
    setCreateName("");
    setCreateSlug("");
    setCreateEmail("");
    setCreatePassword(generateRandomPassword());
    setCreateWhatsapp("");
    setCreatePixKey("");
    setCreatePixCity("BRASILIA");
    setCreateCommission("5.0");
    setCreateCycle("weekly");
    setCreatedCredentials(null);
    setCopiedCredentials(false);
    setShowCreateModal(true);
  }

  function handleNameChange(name: string) {
    setCreateName(name);
    const suggested = name
      .toLowerCase()
      .normalize("NFD")
      .replace(/[\u0300-\u036f]/g, "")
      .replace(/[^a-z0-9]+/g, "-")
      .replace(/(^-|-$)/g, "");
    setCreateSlug(suggested);
  }

  async function handleCreateStoreSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!createName.trim() || !createSlug.trim() || !createEmail.trim() || !createPassword.trim()) {
      showToast("Preencha todos os campos obrigatórios.", "error");
      return;
    }

    try {
      setCreatingStore(true);
      const token = await getAccessToken();
      if (!token) throw new Error("Sessão expirada.");

      const res = await fetch("/api/superadmin/stores/create", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({
          name: createName.trim(),
          slug: createSlug.trim(),
          email: createEmail.trim(),
          password: createPassword.trim(),
          whatsapp: createWhatsapp.trim(),
          pix_key: createPixKey.trim() || null,
          pix_city: createPixCity.trim() || "BRASILIA",
          commission_rate: Number(createCommission) || 10.0,
          billing_cycle: createCycle,
        }),
      });

      const data = await res.json();

      if (!res.ok) {
        throw new Error(data.error || "Falha ao criar loja.");
      }

      setCreatedCredentials({
        storeName: data.store.name,
        email: data.credentials.email,
        password: data.credentials.password,
        slug: data.store.slug,
        loginUrl: `${window.location.origin}/login`,
      });

      showToast(`Loja "${data.store.name}" criada com sucesso!`);
      await loadPlatformData();
    } catch (err: any) {
      showToast(err.message, "error");
    } finally {
      setCreatingStore(false);
    }
  }

  function handleCopyCredentials() {
    if (!createdCredentials) return;
    const text = `🎉 *Sua loja no MeuFiadim está pronta!*\n\n🏪 *Loja:* ${createdCredentials.storeName}\n🔗 *Vitrine Pública:* ${window.location.origin}/${createdCredentials.slug}\n\n🔐 *Acesso ao seu Painel de Vendas:*\n👉 Link: ${createdCredentials.loginUrl}\n📧 E-mail: ${createdCredentials.email}\n🔑 Senha: ${createdCredentials.password}\n\nEntre no link acima, anote seus clientes de fiado e configure sua Chave Pix para receber automático!`;
    navigator.clipboard.writeText(text);
    setCopiedCredentials(true);
    setTimeout(() => setCopiedCredentials(false), 3000);
  }

  function handleOpenEditModal(store: StoreItem) {
    setEditingStore(store);
    setEditName(store.name);
    setEditSlug(store.slug);
    setEditWhatsapp(store.whatsapp || "");
    setEditPixKey(store.pix_key || "");
    setEditPixCity(store.pix_city || "BRASILIA");
    setEditCommission(String(store.commission_rate));
    setEditCycle(store.billing_cycle);
    setEditStatus(store.status);
  }

  async function handleSaveEditStore(e: React.FormEvent) {
    e.preventDefault();
    if (!editingStore) return;

    try {
      setSavingEdit(true);
      const token = await getAccessToken();
      if (!token) throw new Error("Sessão expirada.");

      const patchPayload = {
        name: editName.trim(),
        slug: editSlug.trim(),
        whatsapp: editWhatsapp.replace(/\D/g, ""),
        pix_key: editPixKey.trim() || null,
        pix_city: editPixCity.trim() || "BRASILIA",
        commission_rate: Number(editCommission) || 10.0,
        billing_cycle: editCycle,
        status: editStatus,
      };

      const res = await fetch("/api/superadmin/store", {
        method: "PATCH",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({
          storeId: editingStore.id,
          patch: patchPayload,
        }),
      });

      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Erro ao salvar alterações.");

      if (data.requiresUnblockChoice) {
        setEditingStore(null);
        setUnblockChoiceModal({
          storeId: editingStore.id,
          storeName: data.storeName || editingStore.name,
          pendingCount: data.pendingCount || 1,
          pendingTotalCents: data.pendingTotalCents || 0,
          extraPatch: patchPayload,
        });
        return;
      }

      showToast("Dados da loja atualizados com sucesso!");
      setEditingStore(null);
      await loadPlatformData();
    } catch (err: any) {
      showToast(err.message, "error");
    } finally {
      setSavingEdit(false);
    }
  }

  function handleOpenResetPasswordModal(store: StoreItem) {
    setResetPasswordStore(store);
    setNewPassword(generateRandomPassword());
    setPasswordResetSuccess(null);
  }

  async function handleResetPasswordSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!resetPasswordStore || !newPassword.trim()) return;

    try {
      setResettingPassword(true);
      const token = await getAccessToken();
      if (!token) throw new Error("Sessão expirada.");

      const res = await fetch("/api/superadmin/stores/reset-password", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({
          ownerId: resetPasswordStore.owner_id,
          newPassword: newPassword.trim(),
        }),
      });

      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Falha ao redefinir senha.");

      setPasswordResetSuccess(newPassword.trim());
      showToast("Senha redefinida com sucesso!");
    } catch (err: any) {
      showToast(err.message, "error");
    } finally {
      setResettingPassword(false);
    }
  }

  async function handleQuickToggleStatus(id: string, currentStatus: "active" | "blocked") {
    const newStatus = currentStatus === "active" ? "blocked" : "active";
    try {
      setSavingStoreId(id);
      const token = await getAccessToken();
      if (!token) throw new Error("Sessão expirada.");

      const res = await fetch("/api/superadmin/store", {
        method: "PATCH",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({
          storeId: id,
          patch: { status: newStatus },
        }),
      });

      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Falha ao alterar status.");

      if (data.requiresUnblockChoice) {
        setUnblockChoiceModal({
          storeId: id,
          storeName: data.storeName || "Loja",
          pendingCount: data.pendingCount || 1,
          pendingTotalCents: data.pendingTotalCents || 0,
        });
        return;
      }

      showToast(data.store?.status === "active" ? "Loja liberada com sucesso!" : "Loja bloqueada!");
      await loadPlatformData();
    } catch (err: any) {
      showToast(err.message, "error");
    } finally {
      setSavingStoreId(null);
    }
  }

  async function handleConfirmUnblockChoice(mode: "keep_charges" | "cancel_charges") {
    if (!unblockChoiceModal) return;
    try {
      setUnblockingMode(mode);
      const token = await getAccessToken();
      if (!token) throw new Error("Sessão expirada.");

      const res = await fetch("/api/superadmin/store", {
        method: "PATCH",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({
          storeId: unblockChoiceModal.storeId,
          patch: { ...(unblockChoiceModal.extraPatch || {}), status: "active" },
          unblockMode: mode,
        }),
      });

      const data = await res.json();
      if (!res.ok || !data.ok) {
        throw new Error(data.error || "Não foi possível liberar a loja.");
      }

      showToast(
        mode === "cancel_charges"
          ? `Cobranças pendentes canceladas e loja "${unblockChoiceModal.storeName}" liberada!`
          : `Loja "${unblockChoiceModal.storeName}" liberada manualmente (cobrança mantida em aberto)!`
      );
      setUnblockChoiceModal(null);
      await loadPlatformData();
    } catch (err: any) {
      showToast(err.message, "error");
    } finally {
      setUnblockingMode(null);
    }
  }

  async function handleDeleteStore() {
    if (!deleteConfirmStore) return;

    try {
      setDeleting(true);
      const token = await getAccessToken();
      if (!token) throw new Error("Sessão expirada.");

      const res = await fetch("/api/superadmin/store", {
        method: "DELETE",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({ storeId: deleteConfirmStore.id }),
      });

      const result = await res.json();

      if (!res.ok) {
        throw new Error(result.error || "Falha ao excluir loja.");
      }

      showToast(`Loja "${deleteConfirmStore.name}" excluída.`);
      setDeleteConfirmStore(null);
      await loadPlatformData();
    } catch (err: any) {
      showToast(err.message, "error");
    } finally {
      setDeleting(false);
    }
  }

  async function handleLogout() {
    await supabase.auth.signOut();
    router.push("/login");
  }

  // Filtragem de Lojas
  const filteredStores = useMemo(() => {
    return stores.filter((s) => {
      const q = searchQuery.toLowerCase();
      const matchesSearch =
        s.name.toLowerCase().includes(q) ||
        s.slug.toLowerCase().includes(q) ||
        (s.whatsapp || "").includes(q) ||
        (s.owner_email || "").toLowerCase().includes(q);

      const matchesStatus =
        statusFilter === "all" ? true : s.status === statusFilter;

      return matchesSearch && matchesStatus;
    });
  }, [stores, searchQuery, statusFilter]);

  if (loading) {
    return (
      <div className="min-h-screen bg-[#F8FAFC] flex items-center justify-center p-6">
        <div className="flex items-center gap-3 bg-white px-6 py-4 rounded-2xl shadow-sm border border-slate-200">
          <RefreshCw className="w-5 h-5 text-purple-600 animate-spin" />
          <p className="text-sm font-bold text-slate-700">
            Carregando painel do SuperAdmin...
          </p>
        </div>
      </div>
    );
  }

  if (!authorized) {
    return (
      <div className="min-h-screen bg-[#F8FAFC] flex flex-col items-center justify-center p-6 text-center">
        <div className="bg-white p-8 rounded-3xl shadow-sm border border-slate-200/80 max-w-md w-full space-y-4">
          <div className="w-12 h-12 rounded-2xl bg-rose-50 text-rose-600 flex items-center justify-center mx-auto">
            <AlertCircle className="w-6 h-6 stroke-[2]" />
          </div>
          <h2 className="text-xl font-extrabold text-slate-900">Acesso Restrito</h2>
          <p className="text-sm text-slate-500">
            Esta área é exclusiva para a administração central da plataforma{" "}
            <strong>meufiadim</strong>.
          </p>

          <Link
            href="/login"
            className="inline-flex items-center justify-center gap-2 w-full py-3 px-4 rounded-xl bg-slate-900 hover:bg-slate-800 text-white font-extrabold text-sm transition"
          >
            Fazer Login como Administrador
          </Link>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-[#F8FAFC] text-slate-900 selection:bg-purple-600 selection:text-white">
      {/* Toast Notificação */}
      {toastMsg && (
        <div
          className={`fixed top-6 right-6 z-50 flex items-center gap-2.5 text-xs font-extrabold px-4 py-3 rounded-2xl shadow-2xl transition-all duration-300 ${
            toastMsg.type === "success"
              ? "bg-slate-900 text-white border border-slate-700 shadow-slate-900/30"
              : "bg-rose-600 text-white shadow-rose-600/30"
          }`}
        >
          {toastMsg.type === "success" ? (
            <CheckCircle2 className="w-4 h-4 text-emerald-400" />
          ) : (
            <AlertCircle className="w-4 h-4 text-white" />
          )}
          <span>{toastMsg.text}</span>
        </div>
      )}

      {/* Header Fixo do SuperAdmin */}
      <header className="sticky top-0 z-40 bg-white/80 backdrop-blur-xl border-b border-slate-200/70 shadow-xs">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 py-3.5 flex items-center justify-between gap-4">
          <div className="flex items-center gap-3.5">
            <img
              src="/logo.png"
              alt="meufiadim"
              className="h-10 sm:h-11 w-auto object-contain"
            />
            <div>
              <div className="flex items-center gap-2">
                <span className="inline-flex items-center gap-1 text-[10px] font-extrabold uppercase px-2.5 py-0.5 rounded-full bg-purple-100 text-purple-800 border border-purple-200/70">
                  <Shield className="w-3 h-3 inline" />
                  SuperAdmin
                </span>
                <span className="text-[11px] font-semibold text-slate-400 hidden sm:inline">
                  • Dono da Plataforma
                </span>
              </div>
              <p className="text-xs text-slate-500 font-semibold mt-0.5">
                {currentEmail}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-3">
            {/* Botão Principal: Nova Loja */}
            <button
              onClick={handleOpenCreateModal}
              className="inline-flex items-center gap-2 px-4 py-2.5 rounded-2xl bg-gradient-to-r from-purple-600 to-indigo-600 hover:from-purple-500 hover:to-indigo-500 text-white text-xs sm:text-sm font-extrabold shadow-md shadow-purple-600/25 hover:shadow-purple-600/40 hover:-translate-y-0.5 active:scale-[0.98] transition-all"
            >
              <Plus className="w-4 h-4 stroke-[2.5]" />
              <span>Nova Loja</span>
            </button>

            {/* Status rápido do WhatsApp */}
            <button
              onClick={() => setActiveTab("whatsapp")}
              className={`hidden md:inline-flex items-center gap-2 px-3.5 py-2 rounded-xl text-xs font-bold border transition ${
                zapConnected
                  ? "bg-emerald-50 text-emerald-800 border-emerald-200 hover:bg-emerald-100"
                  : "bg-amber-50 text-amber-800 border-amber-200 hover:bg-amber-100"
              }`}
            >
              <span
                className={`w-2 h-2 rounded-full ${
                  zapConnected ? "bg-emerald-500 animate-pulse" : "bg-amber-500"
                }`}
              />
              <span>{zapConnected ? "Robô Zap Online" : "Conectar Robô Zap"}</span>
            </button>

            <button
              onClick={handleLogout}
              className="p-2.5 sm:px-3.5 sm:py-2 bg-slate-100 hover:bg-rose-50 hover:text-rose-600 text-slate-600 rounded-xl text-xs font-bold flex items-center gap-2 transition active:scale-95 shadow-xs"
              title="Sair da plataforma"
            >
              <LogOut className="w-4 h-4" />
              <span className="hidden sm:inline">Sair</span>
            </button>
          </div>
        </div>
      </header>

      {/* Conteúdo Principal */}
      <main className="max-w-7xl mx-auto px-4 sm:px-6 py-6 sm:py-8 space-y-6">
        {/* Dock de Navegação Superior Moderno (6 Abas Simétricas) */}
        <nav
          aria-label="Menu principal SuperAdmin"
          className="bg-white/95 backdrop-blur-xl p-2 rounded-[24px] border border-slate-200/80 shadow-md shadow-slate-200/50 ring-1 ring-black/[0.03]"
        >
          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-1.5">
            {[
              {
                id: "stores" as const,
                label: "Lojas",
                icon: Store,
                badge: stores.length,
                badgeTone: "neutral" as const,
              },
              {
                id: "overview" as const,
                label: "Visão Geral",
                icon: TrendingUp,
              },
              {
                id: "campaigns" as const,
                label: "Campanhas",
                icon: Megaphone,
                badge: campaignsHistory.length > 0 ? campaignsHistory.length : undefined,
                badgeTone: "purple" as const,
              },
              {
                id: "whatsapp" as const,
                label: "WhatsApp",
                icon: MessageCircle,
                statusDot: zapConnected ? "online" : "offline",
              },
              {
                id: "invoices" as const,
                label: "Comissões",
                icon: Receipt,
                badge: invoices.length > 0 ? invoices.length : undefined,
                badgeTone: "neutral" as const,
              },
              {
                id: "charges" as const,
                label: "Cobranças",
                icon: CreditCard,
                tag: "InfinitePay",
              },
            ].map((item) => {
              const Icon = item.icon;
              const isActive = activeTab === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => setActiveTab(item.id)}
                  className={`group relative h-11 px-3 rounded-2xl text-xs font-extrabold flex items-center justify-center gap-2 whitespace-nowrap transition-all duration-200 ease-out active:scale-[0.98] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-purple-500 ${
                    isActive
                      ? "bg-gradient-to-r from-purple-600 to-indigo-600 text-white shadow-lg shadow-purple-600/25 ring-1 ring-purple-500/20"
                      : "text-slate-600 hover:text-slate-900 hover:bg-slate-100/80"
                  }`}
                >
                  <span
                    className={`w-7 h-7 rounded-xl flex items-center justify-center shrink-0 transition-colors duration-200 ${
                      isActive
                        ? "bg-white/20 text-white"
                        : "bg-slate-100 text-slate-500 group-hover:bg-purple-100/80 group-hover:text-purple-600"
                    }`}
                  >
                    <Icon className="w-4 h-4 stroke-[2]" />
                  </span>

                  <span className="truncate">{item.label}</span>

                  {item.badge !== undefined && (
                    <span
                      className={`px-1.5 py-0.5 rounded-full text-[10px] font-black leading-none shrink-0 ${
                        isActive
                          ? "bg-white/20 text-white"
                          : item.badgeTone === "purple"
                          ? "bg-purple-100 text-purple-700"
                          : "bg-slate-200/80 text-slate-700"
                      }`}
                    >
                      {item.badge}
                    </span>
                  )}

                  {item.statusDot && (
                    <span
                      className={`w-2 h-2 rounded-full shrink-0 ${
                        item.statusDot === "online"
                          ? "bg-emerald-400 animate-pulse shadow-xs shadow-emerald-400/60"
                          : "bg-amber-400"
                      }`}
                    />
                  )}

                  {item.tag && (
                    <span
                      className={`hidden xl:inline-flex px-1.5 py-0.5 rounded-md text-[9px] font-black uppercase tracking-wide leading-none shrink-0 ${
                        isActive
                          ? "bg-white/20 text-white"
                          : "bg-emerald-50 text-emerald-700 border border-emerald-200/70"
                      }`}
                    >
                      PIX
                    </span>
                  )}
                </button>
              );
            })}
          </div>
        </nav>

        {/* ============================================================================== */}
        {/* ABA: GESTÃO DE LOJAS (TENANTS) */}
        {/* ============================================================================== */}
        {activeTab === "stores" && (
          <div className="space-y-4">
            {/* Barra Superior: Busca, Filtros e Ação de Nova Loja */}
            <div className="bg-white p-4 sm:p-5 rounded-3xl border border-slate-200/70 shadow-sm shadow-slate-200/50 flex flex-col md:flex-row items-stretch md:items-center justify-between gap-3.5">
              <div className="relative flex-1 max-w-md">
                <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  placeholder="Buscar por nome, slug, e-mail ou WhatsApp..."
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  className="w-full pl-10 pr-4 py-2.5 bg-slate-50 border border-slate-200/80 rounded-2xl text-xs sm:text-sm font-semibold text-slate-900 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-purple-500 focus:bg-white transition"
                />
              </div>

              <div className="flex flex-wrap items-center justify-between md:justify-end gap-2.5">
                <div className="flex items-center gap-1.5">
                  <button
                    onClick={() => setStatusFilter("all")}
                    className={`px-3 py-1.5 rounded-xl text-xs font-extrabold transition ${
                      statusFilter === "all"
                        ? "bg-slate-900 text-white"
                        : "bg-slate-100 text-slate-600 hover:bg-slate-200"
                    }`}
                  >
                    Todas ({stores.length})
                  </button>
                  <button
                    onClick={() => setStatusFilter("active")}
                    className={`px-3 py-1.5 rounded-xl text-xs font-extrabold transition ${
                      statusFilter === "active"
                        ? "bg-emerald-600 text-white"
                        : "bg-emerald-50 text-emerald-800 hover:bg-emerald-100"
                    }`}
                  >
                    Ativas ({stores.filter((s) => s.status === "active").length})
                  </button>
                  <button
                    onClick={() => setStatusFilter("blocked")}
                    className={`px-3 py-1.5 rounded-xl text-xs font-extrabold transition ${
                      statusFilter === "blocked"
                        ? "bg-rose-600 text-white"
                        : "bg-rose-50 text-rose-800 hover:bg-rose-100"
                    }`}
                  >
                    Bloqueadas ({stores.filter((s) => s.status === "blocked").length})
                  </button>
                </div>

                <button
                  onClick={handleOpenCreateModal}
                  className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-purple-600 hover:bg-purple-700 text-white text-xs font-extrabold shadow-sm active:scale-95 transition"
                >
                  <Plus className="w-3.5 h-3.5" />
                  Cadastrar Loja
                </button>
              </div>
            </div>

            {/* Lista de Lojas */}
            <div className="space-y-3">
              {filteredStores.length === 0 ? (
                <div className="bg-white rounded-3xl p-12 text-center border border-slate-200/70 shadow-xs space-y-4">
                  <div className="w-14 h-14 rounded-3xl bg-purple-50 text-purple-600 flex items-center justify-center mx-auto shadow-xs">
                    <Store className="w-7 h-7 stroke-[1.75]" />
                  </div>
                  <div>
                    <h3 className="text-base font-extrabold text-slate-900">
                      Nenhuma loja cadastrada na plataforma
                    </h3>
                    <p className="text-xs text-slate-500 max-w-sm mx-auto mt-1">
                      Você pode adicionar a primeira loja parceira agora mesmo com e-mail,
                      senha e dados de WhatsApp.
                    </p>
                  </div>
                  <button
                    onClick={handleOpenCreateModal}
                    className="inline-flex items-center gap-2 px-5 py-3 rounded-2xl bg-gradient-to-r from-purple-600 to-indigo-600 text-white text-xs sm:text-sm font-extrabold shadow-lg shadow-purple-600/25 hover:shadow-purple-600/40 hover:-translate-y-0.5 active:scale-95 transition"
                  >
                    <Plus className="w-4 h-4 stroke-[2.5]" />
                    Cadastrar Primeira Loja
                  </button>
                </div>
              ) : (
                filteredStores.map((s) => (
                  <div
                    key={s.id}
                    className="bg-white rounded-3xl p-5 sm:p-6 border border-slate-200/70 shadow-sm shadow-slate-200/50 hover:shadow-md transition-all space-y-4"
                  >
                    {/* Linha 1: Dados da Loja + Status */}
                    <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
                      <div className="space-y-1">
                        <div className="flex items-center gap-2.5">
                          <h4 className="text-base sm:text-lg font-extrabold text-slate-900">
                            {s.name}
                          </h4>
                          <span
                            className={`inline-flex items-center gap-1 text-[10px] font-extrabold px-2.5 py-0.5 rounded-full ${
                              s.status === "active"
                                ? "bg-emerald-50 text-emerald-800 border border-emerald-200"
                                : "bg-rose-50 text-rose-800 border border-rose-200"
                            }`}
                          >
                            <span
                              className={`w-1.5 h-1.5 rounded-full ${
                                s.status === "active" ? "bg-emerald-500" : "bg-rose-500"
                              }`}
                            />
                            {s.status === "active"
                              ? "Ativa"
                              : s.financial_blocked
                              ? "Bloqueada • Cobrança Pendente"
                              : "Bloqueada"}
                          </span>
                        </div>

                        <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-slate-500 font-medium">
                          <a
                            href={`/${s.slug}`}
                            target="_blank"
                            rel="noreferrer"
                            className="inline-flex items-center gap-1 text-purple-700 font-extrabold hover:underline"
                            title="Abrir vitrine pública"
                          >
                            <span>/{s.slug}</span>
                            <ExternalLink className="w-3 h-3" />
                          </a>

                          <span>•</span>
                          <span className="flex items-center gap-1 text-slate-700 font-semibold">
                            <Mail className="w-3 h-3 text-slate-400" />
                            {s.owner_email || "Sem e-mail"}
                          </span>

                          <span>•</span>
                          <span>WhatsApp: {s.whatsapp || "Não cadastrado"}</span>

                          {s.pix_key && (
                            <>
                              <span>•</span>
                              <span className="font-mono text-emerald-700 font-bold">
                                Pix: {s.pix_key}
                              </span>
                            </>
                          )}
                        </div>
                      </div>

                      {/* Métricas Rápidas da Loja */}
                      <div className="flex items-center gap-3.5 text-xs bg-slate-50 p-2.5 px-4 rounded-2xl border border-slate-200/60 shrink-0">
                        <div>
                          <p className="text-[10px] text-slate-400 font-bold uppercase">
                            Clientes
                          </p>
                          <p className="font-extrabold text-slate-900">
                            {s.metrics?.customersCount ?? 0}
                          </p>
                        </div>
                        <div className="w-px h-6 bg-slate-200" />
                        <div>
                          <p className="text-[10px] text-slate-400 font-bold uppercase">
                            Fiado em Aberto
                          </p>
                          <p className="font-extrabold text-amber-600">
                            {formatBRL(s.metrics?.totalBalance ?? 0)}
                          </p>
                        </div>
                        <div className="w-px h-6 bg-slate-200" />
                        <div>
                          <p className="text-[10px] text-slate-400 font-bold uppercase">
                            Vendas
                          </p>
                          <p className="font-extrabold text-emerald-700">
                            {formatBRL(s.metrics?.totalSales ?? 0)}
                          </p>
                        </div>
                      </div>
                    </div>

                    {/* Linha 2: Ações & Gerenciamento Avançado */}
                    <div className="pt-3 border-t border-slate-100 flex flex-wrap items-center justify-between gap-3">
                      <div className="flex flex-wrap items-center gap-2.5 text-xs">
                        <span className="bg-purple-50 text-purple-900 font-bold px-3 py-1.5 rounded-xl border border-purple-200/60">
                          Comissão: <strong>{s.commission_rate}%</strong>
                          {Number(s.commission_rate) !== 10 && (
                            <span className="ml-1.5 text-[10px] font-extrabold px-1.5 py-0.5 rounded bg-amber-100 text-amber-800">
                              personalizada
                            </span>
                          )}
                        </span>
                        <span className="bg-slate-100 text-slate-700 font-semibold px-3 py-1.5 rounded-xl">
                          Ciclo: {s.billing_cycle === "weekly" ? "Semanal" : "Mensal"}
                        </span>
                      </div>

                      <div className="flex flex-wrap items-center gap-2">
                        {/* Editar Loja */}
                        <button
                          onClick={() => handleOpenEditModal(s)}
                          className="px-3 py-1.5 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-extrabold transition active:scale-95 flex items-center gap-1.5"
                          title="Editar dados da loja"
                        >
                          <Pencil className="w-3.5 h-3.5" />
                          Editar
                        </button>

                        {/* Redefinir Senha */}
                        <button
                          onClick={() => handleOpenResetPasswordModal(s)}
                          className="px-3 py-1.5 rounded-xl bg-slate-100 hover:bg-amber-50 hover:text-amber-800 text-slate-700 text-xs font-extrabold transition active:scale-95 flex items-center gap-1.5"
                          title="Redefinir senha de acesso do lojista"
                        >
                          <KeyRound className="w-3.5 h-3.5" />
                          Senha
                        </button>

                        {/* Bloquear / Liberar */}
                        <button
                          onClick={() => handleQuickToggleStatus(s.id, s.status)}
                          disabled={savingStoreId === s.id}
                          className={`px-3 py-1.5 rounded-xl text-xs font-extrabold transition active:scale-95 shadow-xs flex items-center gap-1.5 ${
                            s.status === "active"
                              ? "bg-rose-50 hover:bg-rose-100 text-rose-700 border border-rose-200"
                              : "bg-emerald-50 hover:bg-emerald-100 text-emerald-800 border border-emerald-200"
                          }`}
                        >
                          {s.status === "active" ? (
                            <>
                              <Lock className="w-3.5 h-3.5" />
                              Bloquear
                            </>
                          ) : (
                            <>
                              <Unlock className="w-3.5 h-3.5" />
                              Liberar
                            </>
                          )}
                        </button>

                        {/* Excluir Loja */}
                        <button
                          onClick={() => setDeleteConfirmStore(s)}
                          className="p-2 text-slate-400 hover:text-rose-600 hover:bg-rose-50 rounded-xl transition"
                          title="Excluir loja permanentemente"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>
                    </div>
                  </div>
                ))
              )}
            </div>
          </div>
        )}

        {/* ============================================================================== */}
        {/* ABA: VISÃO GERAL (OVERVIEW) */}
        {/* ============================================================================== */}
        {activeTab === "overview" && (
          <div className="space-y-6">
            {/* Banner de Boas-Vindas */}
            <div className="relative overflow-hidden bg-gradient-to-br from-slate-900 via-purple-950 to-slate-900 text-white rounded-3xl p-6 sm:p-8 shadow-xl border border-purple-900/30">
              <div className="relative z-10 max-w-2xl space-y-2">
                <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-purple-500/20 text-purple-300 text-xs font-extrabold border border-purple-500/30">
                  <Sparkles className="w-3.5 h-3.5" />
                  Painel de Controle Central
                </span>
                <h2 className="text-2xl sm:text-3xl font-extrabold tracking-tight">
                  Gestão Geral do MeuFiadim
                </h2>
                <p className="text-sm text-slate-300 leading-relaxed font-medium">
                  Você é o administrador central da plataforma. Aqui você monitora o
                  volume financeiro, comissões acumuladas e opera o robô oficial de WhatsApp.
                </p>
              </div>
            </div>

            {/* Grid de Métricas Principais (KPIs Globais) */}
            <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
              <div className="bg-white rounded-3xl p-5 sm:p-6 border border-slate-200/70 shadow-sm shadow-slate-200/50 hover:shadow-md transition-all space-y-2">
                <div className="flex items-center justify-between text-slate-400">
                  <span className="text-xs font-extrabold uppercase tracking-wider">
                    Lojas Cadastradas
                  </span>
                  <div className="w-9 h-9 rounded-xl bg-purple-50 text-purple-600 flex items-center justify-center">
                    <Store className="w-4 h-4 stroke-[2]" />
                  </div>
                </div>
                <p className="text-2xl sm:text-3xl font-extrabold text-slate-900 tracking-tight">
                  {stats?.totalStores ?? 0}
                </p>
                <div className="flex items-center gap-2 text-xs font-bold text-slate-500">
                  <span className="text-emerald-700">{stats?.activeStores ?? 0} ativas</span>
                  <span>•</span>
                  <span className="text-rose-600">{stats?.blockedStores ?? 0} bloqueadas</span>
                </div>
              </div>

              <div className="bg-white rounded-3xl p-5 sm:p-6 border border-slate-200/70 shadow-sm shadow-slate-200/50 hover:shadow-md transition-all space-y-2">
                <div className="flex items-center justify-between text-slate-400">
                  <span className="text-xs font-extrabold uppercase tracking-wider">
                    Clientes de Fiado
                  </span>
                  <div className="w-9 h-9 rounded-xl bg-blue-50 text-blue-600 flex items-center justify-center">
                    <Users className="w-4 h-4 stroke-[2]" />
                  </div>
                </div>
                <p className="text-2xl sm:text-3xl font-extrabold text-slate-900 tracking-tight">
                  {stats?.totalCustomers ?? 0}
                </p>
                <p className="text-xs text-slate-500 font-medium">
                  {stats?.totalProducts ?? 0} produtos cadastrados
                </p>
              </div>

              <div className="bg-white rounded-3xl p-5 sm:p-6 border border-slate-200/70 shadow-sm shadow-slate-200/50 hover:shadow-md transition-all space-y-2">
                <div className="flex items-center justify-between text-slate-400">
                  <span className="text-xs font-extrabold uppercase tracking-wider">
                    Vendas Transacionadas
                  </span>
                  <div className="w-9 h-9 rounded-xl bg-emerald-50 text-emerald-600 flex items-center justify-center">
                    <TrendingUp className="w-4 h-4 stroke-[2]" />
                  </div>
                </div>
                <p className="text-2xl sm:text-3xl font-extrabold text-emerald-700 tracking-tight">
                  {formatBRL(stats?.totalSalesVolume ?? 0)}
                </p>
                <p className="text-xs text-slate-500 font-medium">
                  Volume registrado nas lojas
                </p>
              </div>

              <div className="bg-white rounded-3xl p-5 sm:p-6 border border-slate-200/70 shadow-sm shadow-slate-200/50 hover:shadow-md transition-all space-y-2">
                <div className="flex items-center justify-between text-slate-400">
                  <span className="text-xs font-extrabold uppercase tracking-wider">
                    Fiado em Aberto
                  </span>
                  <div className="w-9 h-9 rounded-xl bg-amber-50 text-amber-600 flex items-center justify-center">
                    <Receipt className="w-4 h-4 stroke-[2]" />
                  </div>
                </div>
                <p className="text-2xl sm:text-3xl font-extrabold text-amber-600 tracking-tight">
                  {formatBRL(stats?.totalReceivable ?? 0)}
                </p>
                <p className="text-xs text-slate-500 font-medium">
                  A ser cobrado com Pix Copia e Cola
                </p>
              </div>
            </div>

            {/* Destaque Robô Central + Receita */}
            <div className="grid lg:grid-cols-3 gap-4">
              <div className="lg:col-span-2 bg-white rounded-3xl p-6 border border-slate-200/70 shadow-sm shadow-slate-200/50 flex flex-col justify-between space-y-4">
                <div className="flex items-start justify-between gap-4">
                  <div className="space-y-1">
                    <div className="flex items-center gap-2">
                      <span
                        className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-extrabold ${
                          zapConnected
                            ? "bg-emerald-50 text-emerald-800 border border-emerald-200"
                            : "bg-amber-50 text-amber-800 border border-amber-200"
                        }`}
                      >
                        <span
                          className={`w-2 h-2 rounded-full ${
                            zapConnected ? "bg-emerald-500 animate-pulse" : "bg-amber-500"
                          }`}
                        />
                        {zapConnected
                          ? "Robô Central Conectado e Ativo"
                          : "Aguardando Conexão com WhatsApp"}
                      </span>
                    </div>
                    <h3 className="text-lg font-extrabold text-slate-900 mt-2">
                      Robô Central de Cobranças
                    </h3>
                    <p className="text-xs text-slate-500 font-medium leading-relaxed">
                      Todas as lojas cadastradas na plataforma usam este número central
                      para disparar os lembretes educados de fiado às 09:00 e cobrar no
                      Pix.
                    </p>
                  </div>

                  <div className="w-12 h-12 rounded-2xl bg-purple-50 text-purple-700 flex items-center justify-center shrink-0">
                    <MessageCircle className="w-6 h-6 stroke-[2]" />
                  </div>
                </div>

                <div className="pt-2 flex flex-wrap gap-2.5">
                  <button
                    onClick={() => setActiveTab("whatsapp")}
                    className="px-4 py-2.5 bg-purple-600 hover:bg-purple-700 text-white rounded-xl text-xs font-extrabold flex items-center gap-2 transition active:scale-95 shadow-md shadow-purple-600/20"
                  >
                    <QrCode className="w-4 h-4" />
                    Gerenciar WhatsApp Central
                  </button>

                  <button
                    onClick={() => fetchZapStatus(true)}
                    className="px-4 py-2.5 bg-slate-100 hover:bg-slate-200 text-slate-700 rounded-xl text-xs font-bold flex items-center gap-1.5 transition active:scale-95"
                  >
                    <RefreshCw className="w-3.5 h-3.5" />
                    Atualizar Status
                  </button>
                </div>
              </div>

              <div className="bg-gradient-to-br from-purple-900 to-indigo-950 text-white rounded-3xl p-6 shadow-md flex flex-col justify-between space-y-4">
                <div>
                  <span className="text-[11px] font-extrabold uppercase tracking-wider text-purple-200">
                    Receita da Plataforma
                  </span>
                  <p className="text-3xl font-extrabold mt-2 tracking-tight text-white">
                    {formatBRL(stats?.totalCommissionDue ?? 0)}
                  </p>
                  <p className="text-xs text-purple-200 font-medium mt-1">
                    Comissões acumuladas para faturamento
                  </p>
                </div>

                <div className="pt-2 border-t border-purple-800/60 flex items-center justify-between text-xs text-purple-200">
                  <span>Comissões já pagas:</span>
                  <span className="font-extrabold text-emerald-300">
                    {formatBRL(stats?.totalCommissionPaid ?? 0)}
                  </span>
                </div>
              </div>
            </div>
          </div>
        )}

        {/* ============================================================================== */}
        {/* ABA: CAMPANHAS & COMUNICADOS PARA LOJISTAS */}
        {/* ============================================================================== */}
        {activeTab === "campaigns" && (
          <div className="space-y-6">
            {/* Banner de Cabeçalho */}
            <div className="relative overflow-hidden bg-gradient-to-r from-purple-950 via-indigo-950 to-slate-950 rounded-3xl p-6 sm:p-8 text-white shadow-xl shadow-purple-950/20 border border-purple-800/40">
              <div className="absolute -right-10 -bottom-10 w-72 h-72 bg-purple-500/10 rounded-full blur-3xl pointer-events-none" />
              <div className="relative z-10 flex flex-col md:flex-row md:items-center justify-between gap-6">
                <div className="space-y-2 max-w-2xl">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-[11px] font-extrabold uppercase tracking-wider bg-purple-500/20 text-purple-200 border border-purple-400/30">
                      <Megaphone className="w-3.5 h-3.5 text-purple-300" />
                      Central de Campanhas & Avisos
                    </span>

                    {zapConnected ? (
                      <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-[11px] font-bold bg-emerald-500/20 text-emerald-300 border border-emerald-400/30">
                        <span className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse" />
                        Robô Oficial Pronto para Disparo
                      </span>
                    ) : (
                      <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-[11px] font-bold bg-amber-500/20 text-amber-300 border border-amber-400/30">
                        <span className="w-2 h-2 rounded-full bg-amber-400" />
                        Robô Desconectado (Conecte na aba WhatsApp Central)
                      </span>
                    )}
                  </div>

                  <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight text-white">
                    Envie Novidades, Avisos e Promoções em Massa
                  </h1>
                  <p className="text-slate-300 text-xs sm:text-sm leading-relaxed">
                    Comunique-se diretamente com o WhatsApp dos lojistas da plataforma. As mensagens contam com personalização dinâmica por loja e cadência segura de disparo.
                  </p>
                </div>

                <div className="flex items-center gap-3 shrink-0">
                  <div className="bg-white/10 backdrop-blur-md rounded-2xl p-4 border border-white/10 text-center min-w-[130px]">
                    <span className="text-2xl sm:text-3xl font-extrabold text-white block">
                      {stores.length}
                    </span>
                    <span className="text-[11px] text-purple-200 uppercase font-semibold">
                      Lojas Totais
                    </span>
                  </div>
                  <div className="bg-emerald-500/15 backdrop-blur-md rounded-2xl p-4 border border-emerald-400/20 text-center min-w-[130px]">
                    <span className="text-2xl sm:text-3xl font-extrabold text-emerald-300 block">
                      {stores.filter((s) => s.status === "active").length}
                    </span>
                    <span className="text-[11px] text-emerald-200 uppercase font-semibold">
                      Lojas Ativas
                    </span>
                  </div>
                </div>
              </div>
            </div>

            {/* Passo 1: Seleção de Público-Alvo */}
            <div className="bg-white rounded-3xl p-6 sm:p-7 border border-slate-200/70 shadow-sm shadow-slate-200/50 space-y-4">
              <div>
                <h2 className="text-sm sm:text-base font-extrabold text-slate-900 flex items-center gap-2">
                  <Users className="w-4 h-4 text-purple-600" />
                  1. Selecione o Público-Alvo do Comunicado
                </h2>
                <p className="text-xs text-slate-500 mt-0.5">
                  Escolha quem deve receber esta mensagem no WhatsApp oficial.
                </p>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3">
                {/* Opção: Todas as Lojas */}
                <button
                  type="button"
                  onClick={() => setCampaignTarget("all")}
                  className={`p-4 rounded-2xl text-left border transition-all duration-150 flex flex-col justify-between gap-3 ${
                    campaignTarget === "all"
                      ? "ring-2 ring-purple-600 bg-purple-50/60 border-purple-300 shadow-xs"
                      : "bg-white border-slate-200/80 hover:border-slate-300 hover:bg-slate-50/50"
                  }`}
                >
                  <div className="flex items-center justify-between">
                    <span
                      className={`p-2 rounded-xl ${
                        campaignTarget === "all"
                          ? "bg-purple-600 text-white"
                          : "bg-slate-100 text-slate-600"
                      }`}
                    >
                      <Store className="w-4 h-4" />
                    </span>
                    <span className="text-xs font-bold px-2 py-0.5 rounded-full bg-slate-100 text-slate-700">
                      {stores.length} lojas
                    </span>
                  </div>
                  <div>
                    <strong className="block text-sm font-extrabold text-slate-900">
                      Todas as Lojas
                    </strong>
                    <span className="text-xs text-slate-500 block mt-0.5 leading-snug">
                      Dispara para toda a base com WhatsApp cadastrado.
                    </span>
                  </div>
                </button>

                {/* Opção: Lojas Ativas */}
                <button
                  type="button"
                  onClick={() => setCampaignTarget("active")}
                  className={`p-4 rounded-2xl text-left border transition-all duration-150 flex flex-col justify-between gap-3 ${
                    campaignTarget === "active"
                      ? "ring-2 ring-purple-600 bg-purple-50/60 border-purple-300 shadow-xs"
                      : "bg-white border-slate-200/80 hover:border-slate-300 hover:bg-slate-50/50"
                  }`}
                >
                  <div className="flex items-center justify-between">
                    <span
                      className={`p-2 rounded-xl ${
                        campaignTarget === "active"
                          ? "bg-emerald-600 text-white"
                          : "bg-slate-100 text-slate-600"
                      }`}
                    >
                      <CheckCircle2 className="w-4 h-4" />
                    </span>
                    <span className="text-xs font-bold px-2 py-0.5 rounded-full bg-emerald-50 text-emerald-700">
                      {stores.filter((s) => s.status === "active").length} ativas
                    </span>
                  </div>
                  <div>
                    <strong className="block text-sm font-extrabold text-slate-900">
                      Apenas Lojas Ativas
                    </strong>
                    <span className="text-xs text-slate-500 block mt-0.5 leading-snug">
                      Lojistas operando normalmente com o fiado em dia.
                    </span>
                  </div>
                </button>

                {/* Opção: Lojas Bloqueadas */}
                <button
                  type="button"
                  onClick={() => setCampaignTarget("blocked")}
                  className={`p-4 rounded-2xl text-left border transition-all duration-150 flex flex-col justify-between gap-3 ${
                    campaignTarget === "blocked"
                      ? "ring-2 ring-purple-600 bg-purple-50/60 border-purple-300 shadow-xs"
                      : "bg-white border-slate-200/80 hover:border-slate-300 hover:bg-slate-50/50"
                  }`}
                >
                  <div className="flex items-center justify-between">
                    <span
                      className={`p-2 rounded-xl ${
                        campaignTarget === "blocked"
                          ? "bg-rose-600 text-white"
                          : "bg-slate-100 text-slate-600"
                      }`}
                    >
                      <Lock className="w-4 h-4" />
                    </span>
                    <span className="text-xs font-bold px-2 py-0.5 rounded-full bg-rose-50 text-rose-700">
                      {stores.filter((s) => s.status === "blocked").length} bloqueadas
                    </span>
                  </div>
                  <div>
                    <strong className="block text-sm font-extrabold text-slate-900">
                      Lojas Bloqueadas
                    </strong>
                    <span className="text-xs text-slate-500 block mt-0.5 leading-snug">
                      Envie comunicados de regularização e reativação.
                    </span>
                  </div>
                </button>

                {/* Opção: Lojas Específicas */}
                <button
                  type="button"
                  onClick={() => setCampaignTarget("selected")}
                  className={`p-4 rounded-2xl text-left border transition-all duration-150 flex flex-col justify-between gap-3 ${
                    campaignTarget === "selected"
                      ? "ring-2 ring-purple-600 bg-purple-50/60 border-purple-300 shadow-xs"
                      : "bg-white border-slate-200/80 hover:border-slate-300 hover:bg-slate-50/50"
                  }`}
                >
                  <div className="flex items-center justify-between">
                    <span
                      className={`p-2 rounded-xl ${
                        campaignTarget === "selected"
                          ? "bg-amber-500 text-white"
                          : "bg-slate-100 text-slate-600"
                      }`}
                    >
                      <Users className="w-4 h-4" />
                    </span>
                    <span className="text-xs font-bold px-2 py-0.5 rounded-full bg-amber-50 text-amber-700">
                      {selectedCampaignStoreIds.length} selec.
                    </span>
                  </div>
                  <div>
                    <strong className="block text-sm font-extrabold text-slate-900">
                      Lojas Específicas
                    </strong>
                    <span className="text-xs text-slate-500 block mt-0.5 leading-snug">
                      Escolha 1 ou mais lojas manualmente.
                    </span>
                  </div>
                </button>

                {/* Opção: Disparo de Teste */}
                <button
                  type="button"
                  onClick={() => setCampaignTarget("test")}
                  className={`p-4 rounded-2xl text-left border transition-all duration-150 flex flex-col justify-between gap-3 ${
                    campaignTarget === "test"
                      ? "ring-2 ring-purple-600 bg-purple-50/60 border-purple-300 shadow-xs"
                      : "bg-white border-slate-200/80 hover:border-slate-300 hover:bg-slate-50/50"
                  }`}
                >
                  <div className="flex items-center justify-between">
                    <span
                      className={`p-2 rounded-xl ${
                        campaignTarget === "test"
                          ? "bg-indigo-600 text-white"
                          : "bg-slate-100 text-slate-600"
                      }`}
                    >
                      <Smartphone className="w-4 h-4" />
                    </span>
                    <span className="text-xs font-bold px-2 py-0.5 rounded-full bg-indigo-50 text-indigo-700">
                      Ambiente de Teste
                    </span>
                  </div>
                  <div>
                    <strong className="block text-sm font-extrabold text-slate-900">
                      Envio de Teste Próprio
                    </strong>
                    <span className="text-xs text-slate-500 block mt-0.5 leading-snug">
                      Dispara apenas para o seu WhatsApp pessoal.
                    </span>
                  </div>
                </button>
              </div>

              {campaignTarget === "selected" && (
                <div className="mt-4 p-4 rounded-2xl bg-slate-50 border border-slate-200/80 space-y-3">
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                    <input
                      type="text"
                      value={campaignStoreSearch}
                      onChange={(e) => setCampaignStoreSearch(e.target.value)}
                      placeholder="Buscar loja por nome, slug ou WhatsApp..."
                      className="flex-1 px-3.5 py-2 rounded-xl border border-slate-200 bg-white text-xs text-slate-800 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-purple-500"
                    />
                    <div className="flex items-center gap-2 shrink-0">
                      <button
                        type="button"
                        onClick={() =>
                          setSelectedCampaignStoreIds(
                            filteredCampaignStores.filter((s) => s.whatsapp).map((s) => s.id)
                          )
                        }
                        className="px-3 py-2 rounded-xl bg-white border border-slate-200 text-xs font-bold text-slate-700 hover:bg-slate-100 transition"
                      >
                        Selecionar todas
                      </button>
                      <button
                        type="button"
                        onClick={() => setSelectedCampaignStoreIds([])}
                        className="px-3 py-2 rounded-xl bg-white border border-slate-200 text-xs font-bold text-slate-500 hover:bg-slate-100 transition"
                      >
                        Limpar
                      </button>
                    </div>
                  </div>

                  <div className="max-h-56 overflow-y-auto space-y-1.5 pr-1">
                    {filteredCampaignStores.length === 0 ? (
                      <p className="text-xs text-slate-500 text-center py-4">
                        Nenhuma loja encontrada para a busca.
                      </p>
                    ) : (
                      filteredCampaignStores.map((store) => {
                        const hasWhatsapp = Boolean(store.whatsapp && store.whatsapp.replace(/\D/g, "").length >= 10);
                        const checked = selectedCampaignStoreIds.includes(store.id);
                        return (
                          <label
                            key={store.id}
                            className={`flex items-center justify-between gap-3 p-2.5 rounded-xl border text-xs transition ${
                              !hasWhatsapp
                                ? "bg-slate-100/70 border-slate-200 opacity-60 cursor-not-allowed"
                                : checked
                                ? "bg-purple-50/70 border-purple-300 cursor-pointer"
                                : "bg-white border-slate-200 hover:border-slate-300 cursor-pointer"
                            }`}
                          >
                            <div className="flex items-center gap-2.5 min-w-0">
                              <input
                                type="checkbox"
                                checked={checked}
                                disabled={!hasWhatsapp}
                                onChange={() => toggleCampaignStore(store.id)}
                                className="w-4 h-4 rounded accent-purple-600 shrink-0"
                              />
                              <div className="min-w-0">
                                <span className="font-bold text-slate-900 block truncate">
                                  {store.name}
                                </span>
                                <span className="text-[11px] text-slate-500 block truncate">
                                  /{store.slug} • {hasWhatsapp ? store.whatsapp : "Sem WhatsApp válido"}
                                </span>
                              </div>
                            </div>
                            <span
                              className={`text-[10px] font-bold px-2 py-0.5 rounded-full shrink-0 ${
                                store.status === "active"
                                  ? "bg-emerald-50 text-emerald-700"
                                  : "bg-rose-50 text-rose-700"
                              }`}
                            >
                              {store.status === "active" ? "Ativa" : "Bloqueada"}
                            </span>
                          </label>
                        );
                      })
                    )}
                  </div>
                </div>
              )}
            </div>

            {/* Passo 2: Modelos Prontos de Comunicação */}
            <div className="bg-white rounded-3xl p-6 sm:p-7 border border-slate-200/70 shadow-sm shadow-slate-200/50 space-y-4">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div>
                  <h2 className="text-sm sm:text-base font-extrabold text-slate-900 flex items-center gap-2">
                    <Sparkles className="w-4 h-4 text-purple-600" />
                    2. Escolha um Modelo Rápido de Alta Conversão
                  </h2>
                  <p className="text-xs text-slate-500 mt-0.5">
                    Clique para carregar uma mensagem pré-formatada e pronta para disparo, ou crie seus próprios modelos reutilizáveis.
                  </p>
                </div>

                <button
                  type="button"
                  onClick={() => openNewTemplateModal(false)}
                  className="px-3.5 py-2 rounded-xl bg-purple-600 hover:bg-purple-700 text-white text-xs font-extrabold flex items-center gap-1.5 shadow-sm shadow-purple-600/20 active:scale-95 transition self-start sm:self-auto shrink-0"
                >
                  <Plus className="w-3.5 h-3.5" />
                  <span>Criar Novo Modelo</span>
                </button>
              </div>

              <div className="flex flex-wrap gap-2.5">
                {allTemplates.map((tpl) => (
                  <div
                    key={tpl.id}
                    className={`inline-flex items-center rounded-xl border transition-all duration-150 ${
                      selectedTemplateId === tpl.id
                        ? "bg-purple-600 text-white border-purple-600 shadow-sm shadow-purple-600/20"
                        : tpl.isCustom
                        ? "bg-indigo-50/70 hover:bg-indigo-100/70 text-slate-800 border-indigo-200"
                        : "bg-slate-50 hover:bg-slate-100 text-slate-700 border-slate-200/80 hover:border-slate-300"
                    }`}
                  >
                    <button
                      type="button"
                      onClick={() => applyTemplate(tpl)}
                      className="px-3.5 py-2.5 text-xs font-bold flex items-center gap-2 active:scale-95 transition"
                    >
                      <span
                        className={`text-[10px] uppercase font-extrabold px-1.5 py-0.5 rounded ${
                          selectedTemplateId === tpl.id
                            ? "bg-white/20 text-white"
                            : tpl.isCustom
                            ? "bg-indigo-100 text-indigo-700"
                            : "bg-purple-100 text-purple-700"
                        }`}
                      >
                        {tpl.tag}
                      </span>
                      <span>{tpl.title}</span>
                    </button>

                    {tpl.isCustom && (
                      <div className="flex items-center pr-2 gap-1 border-l border-black/10 pl-1.5">
                        <button
                          type="button"
                          onClick={() => openEditTemplateModal(tpl)}
                          title="Editar modelo"
                          className={`p-1 rounded-lg transition ${
                            selectedTemplateId === tpl.id
                              ? "hover:bg-white/20 text-white"
                              : "hover:bg-white text-slate-500 hover:text-indigo-700"
                          }`}
                        >
                          <Pencil className="w-3 h-3" />
                        </button>
                        <button
                          type="button"
                          onClick={() => handleDeleteCustomTemplate(tpl.id)}
                          title="Excluir modelo"
                          className={`p-1 rounded-lg transition ${
                            selectedTemplateId === tpl.id
                              ? "hover:bg-white/20 text-white"
                              : "hover:bg-white text-slate-400 hover:text-rose-600"
                          }`}
                        >
                          <Trash2 className="w-3 h-3" />
                        </button>
                      </div>
                    )}
                  </div>
                ))}
              </div>
            </div>

            {/* Passo 3: Editor de Mensagem e Prévia Realista do WhatsApp */}
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
              {/* Coluna Esquerda: Editor (7 Colunas) */}
              <div className="lg:col-span-7 bg-white rounded-3xl p-6 sm:p-7 border border-slate-200/70 shadow-sm shadow-slate-200/50 space-y-5">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                  <div>
                    <h2 className="text-sm sm:text-base font-extrabold text-slate-900 flex items-center gap-2">
                      <Pencil className="w-4 h-4 text-purple-600" />
                      3. Redija a Mensagem do Comunicado
                    </h2>
                    <p className="text-xs text-slate-500 mt-0.5">
                      Utilize as variáveis automáticas para personalizar o texto para cada lojista.
                    </p>
                  </div>
                  {campaignMessage.trim() && (
                    <button
                      type="button"
                      onClick={() => openNewTemplateModal(true)}
                      className="px-3 py-1.5 rounded-xl bg-indigo-50 hover:bg-indigo-100 text-indigo-700 border border-indigo-200 text-xs font-extrabold flex items-center gap-1.5 shrink-0 self-start sm:self-auto transition"
                    >
                      <Sparkles className="w-3.5 h-3.5" />
                      <span>Salvar texto como Modelo</span>
                    </button>
                  )}
                </div>

                {/* Título Interno */}
                <div className="space-y-1.5">
                  <label className="text-xs font-bold text-slate-700 block">
                    Título / Identificador Interno da Campanha
                  </label>
                  <input
                    type="text"
                    value={campaignTitle}
                    onChange={(e) => setCampaignTitle(e.target.value)}
                    placeholder="Ex: Novidades da Versão 2.0 • Fevereiro 2026"
                    className="w-full px-4 py-2.5 rounded-xl border border-slate-200 text-xs sm:text-sm font-medium focus:ring-2 focus:ring-purple-600/20 focus:border-purple-600 outline-none transition"
                  />
                </div>

                {/* Chips de Tags / Variáveis Dinâmicas */}
                <div className="space-y-2 bg-slate-50/70 p-3.5 rounded-2xl border border-slate-200/60">
                  <span className="text-[11px] font-extrabold uppercase tracking-wider text-slate-500 block">
                    Inserir Variáveis Automáticas (clique para adicionar):
                  </span>
                  <div className="flex flex-wrap gap-1.5">
                    <button
                      type="button"
                      onClick={() => insertTag("{nome_loja}")}
                      className="px-2.5 py-1 rounded-lg bg-white hover:bg-purple-50 text-slate-700 hover:text-purple-700 border border-slate-200 hover:border-purple-300 text-xs font-bold shadow-2xs active:scale-95 transition"
                      title="Substituído pelo nome de cada loja cadastrada"
                    >
                      <code className="text-purple-600 font-mono">{"{nome_loja}"}</code> (Nome)
                    </button>
                    <button
                      type="button"
                      onClick={() => insertTag("{slug}")}
                      className="px-2.5 py-1 rounded-lg bg-white hover:bg-purple-50 text-slate-700 hover:text-purple-700 border border-slate-200 hover:border-purple-300 text-xs font-bold shadow-2xs active:scale-95 transition"
                      title="Substituído pelo link/slug da loja"
                    >
                      <code className="text-purple-600 font-mono">{"{slug}"}</code> (Slug)
                    </button>
                    <button
                      type="button"
                      onClick={() => insertTag("{comissao}")}
                      className="px-2.5 py-1 rounded-lg bg-white hover:bg-purple-50 text-slate-700 hover:text-purple-700 border border-slate-200 hover:border-purple-300 text-xs font-bold shadow-2xs active:scale-95 transition"
                      title="Substituído pela taxa de comissão da loja (ex: 8%)"
                    >
                      <code className="text-purple-600 font-mono">{"{comissao}"}</code> (Taxa %)
                    </button>
                    <button
                      type="button"
                      onClick={() => insertTag("{link_loja}")}
                      className="px-2.5 py-1 rounded-lg bg-white hover:bg-purple-50 text-slate-700 hover:text-purple-700 border border-slate-200 hover:border-purple-300 text-xs font-bold shadow-2xs active:scale-95 transition"
                      title="Substituído pelo link público completo da loja"
                    >
                      <code className="text-purple-600 font-mono">{"{link_loja}"}</code> (Link Direto)
                    </button>
                  </div>
                </div>

                {/* Barra de Formatação do WhatsApp */}
                <div className="flex flex-wrap items-center justify-between gap-2 pt-1 border-t border-slate-100">
                  <div className="flex items-center gap-1">
                    <button
                      type="button"
                      onClick={() => insertFormatting("*")}
                      className="p-1.5 px-2.5 rounded-lg bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-extrabold transition active:scale-95"
                      title="Texto em Negrito (*palavra*)"
                    >
                      <Bold className="w-3.5 h-3.5 inline mr-1" /> Negrito
                    </button>
                    <button
                      type="button"
                      onClick={() => insertFormatting("_")}
                      className="p-1.5 px-2.5 rounded-lg bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-bold transition active:scale-95"
                      title="Texto em Itálico (_palavra_)"
                    >
                      <Italic className="w-3.5 h-3.5 inline mr-1" /> Itálico
                    </button>
                    <button
                      type="button"
                      onClick={() => insertFormatting("~")}
                      className="p-1.5 px-2.5 rounded-lg bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-bold transition active:scale-95"
                      title="Texto Tachado (~palavra~)"
                    >
                      <s>Tachado</s>
                    </button>
                  </div>

                  <div className="flex items-center gap-1 text-sm">
                    {["🚀", "💡", "📢", "💰", "✅", "📲", "👋", "✨"].map((emoji) => (
                      <button
                        key={emoji}
                        type="button"
                        onClick={() => setCampaignMessage((prev) => `${prev} ${emoji}`)}
                        className="p-1 hover:bg-slate-100 rounded text-base transition active:scale-90"
                      >
                        {emoji}
                      </button>
                    ))}
                  </div>
                </div>

                {/* Textarea Principal */}
                <div className="space-y-1.5">
                  <textarea
                    rows={10}
                    value={campaignMessage}
                    onChange={(e) => setCampaignMessage(e.target.value)}
                    placeholder="Escreva sua mensagem aqui utilizando formatação do WhatsApp e variáveis automáticas..."
                    className="w-full p-4 rounded-2xl border border-slate-200 text-xs sm:text-sm font-medium focus:ring-2 focus:ring-purple-600/20 focus:border-purple-600 outline-none transition leading-relaxed resize-y font-sans"
                  />
                  <div className="flex items-center justify-between text-xs text-slate-400 font-semibold px-1">
                    <span>
                      Destinatários estimados:{" "}
                      <strong className="text-purple-600">{targetStoreCount} lojista(s)</strong>
                    </span>
                    <span>{campaignMessage.length} caracteres</span>
                  </div>
                </div>

                {/* Barra de Ações: Teste e Disparo em Massa */}
                <div className="pt-4 border-t border-slate-100 space-y-4">
                  {/* Bloco de Envio de Teste */}
                  <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2 bg-slate-50 p-3 rounded-2xl border border-slate-200/80">
                    <div className="flex-1">
                      <span className="text-[11px] font-bold text-slate-500 block uppercase tracking-wider mb-1">
                        Disparar Teste para Meu WhatsApp:
                      </span>
                      <input
                        type="tel"
                        value={campaignTestPhone}
                        onChange={(e) => setCampaignTestPhone(e.target.value)}
                        placeholder="Ex: 31988943288 (DDD + Número)"
                        className="w-full px-3 py-2 rounded-xl bg-white border border-slate-200 text-xs font-semibold focus:ring-2 focus:ring-purple-600/20 outline-none"
                      />
                    </div>
                    <button
                      type="button"
                      onClick={handleSendTestCampaign}
                      disabled={sendingTestCampaign || !campaignMessage.trim()}
                      className="py-2.5 px-4 rounded-xl bg-slate-200 hover:bg-slate-300 text-slate-800 font-extrabold text-xs transition active:scale-95 disabled:opacity-50 flex items-center justify-center gap-2 self-end sm:self-auto min-h-[40px]"
                    >
                      {sendingTestCampaign ? (
                        <>
                          <RefreshCw className="w-3.5 h-3.5 animate-spin" />
                          <span>Enviando...</span>
                        </>
                      ) : (
                        <>
                          <Send className="w-3.5 h-3.5" />
                          <span>Enviar Teste Agora</span>
                        </>
                      )}
                    </button>
                  </div>

                  {/* Botão Principal: Disparar Campanha */}
                  <button
                    type="button"
                    onClick={() => setCampaignConfirmOpen(true)}
                    disabled={
                      sendingCampaign ||
                      targetStoreCount === 0 ||
                      !campaignMessage.trim() ||
                      !zapConnected
                    }
                    className="w-full py-4 px-6 rounded-2xl bg-gradient-to-r from-purple-600 via-indigo-600 to-purple-700 hover:from-purple-700 hover:to-indigo-800 text-white font-extrabold text-sm sm:text-base transition shadow-lg shadow-purple-600/25 active:scale-[0.98] disabled:opacity-40 disabled:cursor-not-allowed flex items-center justify-center gap-2.5 min-h-[52px]"
                  >
                    <SendHorizontal className="w-5 h-5" />
                    <span>
                      Disparar Comunicado para {targetStoreCount}{" "}
                      {targetStoreCount === 1 ? "Lojista" : "Lojistas"}
                    </span>
                  </button>

                  {!zapConnected && (
                    <p className="text-xs text-amber-600 font-bold text-center flex items-center justify-center gap-1.5">
                      <AlertCircle className="w-4 h-4 shrink-0" />
                      Para disparar em massa, conecte o robô central na aba WhatsApp Central.
                    </p>
                  )}
                </div>
              </div>

              {/* Coluna Direita: Prévia Realista do WhatsApp (5 Colunas) */}
              <div className="lg:col-span-5 space-y-4">
                <div className="bg-white rounded-3xl p-5 border border-slate-200/70 shadow-sm shadow-slate-200/50">
                  <div className="flex items-center justify-between mb-3 px-1">
                    <span className="text-xs font-extrabold text-slate-800 flex items-center gap-1.5 uppercase tracking-wider">
                      <Smartphone className="w-4 h-4 text-emerald-600" />
                      Prévia Realista no WhatsApp
                    </span>
                    <span className="text-[11px] font-bold text-emerald-700 bg-emerald-50 px-2.5 py-0.5 rounded-full border border-emerald-200">
                      Ao Vivo
                    </span>
                  </div>

                  {/* Moldura do Celular */}
                  <div className="rounded-3xl border-4 border-slate-800 overflow-hidden shadow-xl bg-slate-900">
                    {/* Topo do Celular / WhatsApp Header */}
                    <div className="bg-[#075E54] text-white p-3.5 flex items-center justify-between">
                      <div className="flex items-center gap-2.5">
                        <div className="w-8 h-8 rounded-full bg-emerald-700 border border-white/20 flex items-center justify-center font-black text-xs text-white shadow-xs">
                          MF
                        </div>
                        <div>
                          <div className="flex items-center gap-1">
                            <span className="font-extrabold text-xs text-white leading-tight">
                              MeuFiadim Oficial
                            </span>
                            <span className="w-3 h-3 rounded-full bg-emerald-400 inline-flex items-center justify-center text-[8px] text-slate-900 font-black">
                              ✓
                            </span>
                          </div>
                          <span className="text-[10px] text-emerald-200 block leading-tight">
                            Conta Comercial • Online
                          </span>
                        </div>
                      </div>
                      <div className="text-emerald-200 text-xs font-bold">
                        {new Date().toLocaleTimeString("pt-BR", { hour: "2-digit", minute: "2-digit" })}
                      </div>
                    </div>

                    {/* Fundo do Chat do WhatsApp */}
                    <div className="bg-[#EFEAE2] p-4 min-h-[380px] flex flex-col justify-between relative">
                      {/* Selo de Criptografia */}
                      <div className="mx-auto max-w-[260px] bg-[#FFEECD] text-[#5E5136] text-[10px] font-medium text-center px-3 py-1.5 rounded-lg shadow-2xs leading-tight">
                        🔒 As mensagens são protegidas com a criptografia de ponta a ponta.
                      </div>

                      {/* Balão da Mensagem */}
                      <div className="my-auto py-2">
                        <div className="bg-[#E7FFDB] rounded-2xl rounded-tr-xs p-3.5 shadow-xs text-slate-900 text-xs sm:text-[13px] max-w-[92%] ml-auto border border-emerald-200/50 space-y-1.5 relative">
                          {renderFormattedWhatsapp(previewRenderedText)}

                          <div className="flex items-center justify-end gap-1 pt-1 text-[10px] text-slate-500 font-medium">
                            <span>
                              {new Date().toLocaleTimeString("pt-BR", {
                                hour: "2-digit",
                                minute: "2-digit",
                              })}
                            </span>
                            <CheckCheck className="w-3.5 h-3.5 text-sky-500 inline" />
                          </div>
                        </div>
                      </div>

                      {/* Nota Explicativa */}
                      <div className="text-[10px] text-slate-500 text-center font-medium bg-white/70 py-1.5 px-3 rounded-xl backdrop-blur-xs border border-slate-200/50">
                        Mostrando exemplo com os dados da loja:{" "}
                        <strong className="text-slate-700">{previewStore.name}</strong>
                      </div>
                    </div>
                  </div>
                </div>

                {/* Card de Dicas de Redação */}
                <div className="bg-purple-50/60 rounded-3xl p-5 border border-purple-200/60 text-xs text-purple-900 space-y-2">
                  <h3 className="font-extrabold flex items-center gap-1.5 text-purple-950">
                    <Sparkles className="w-3.5 h-3.5 text-purple-600" />
                    Boas Práticas para Disparo de Campanhas
                  </h3>
                  <ul className="space-y-1.5 text-slate-600 list-disc list-inside">
                    <li>Seja direto e foque em como a novidade ajuda o lojista a lucrar mais.</li>
                    <li>Sempre insira o link direto usando <code className="text-purple-700 font-mono">{"{link_loja}"}</code>.</li>
                    <li>O disparo é cadenciado a cada 1.8 segundos para garantir 100% de entrega sem bloqueios.</li>
                  </ul>
                </div>
              </div>
            </div>

            {/* Histórico de Campanhas Enviadas */}
            <div className="bg-white rounded-3xl p-6 sm:p-7 border border-slate-200/70 shadow-sm shadow-slate-200/50 space-y-4">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                <div>
                  <h2 className="text-sm sm:text-base font-extrabold text-slate-900 flex items-center gap-2">
                    <History className="w-4 h-4 text-purple-600" />
                    Histórico de Comunicados Disparados ({campaignsHistory.length})
                  </h2>
                  <p className="text-xs text-slate-500 mt-0.5">
                    Registro de campanhas e comunicados enviados recentemente pela plataforma.
                  </p>
                </div>
              </div>

              {campaignsHistory.length === 0 ? (
                <div className="text-center py-12 px-4 rounded-2xl bg-slate-50/60 border border-dashed border-slate-200">
                  <div className="w-12 h-12 rounded-2xl bg-purple-100 text-purple-600 flex items-center justify-center mx-auto mb-3">
                    <Megaphone className="w-6 h-6" />
                  </div>
                  <h3 className="text-sm font-extrabold text-slate-800">
                    Nenhum comunicado enviado ainda
                  </h3>
                  <p className="text-xs text-slate-500 mt-1 max-w-sm mx-auto">
                    Quando você disparar uma campanha para seus lojistas, o histórico completo com métricas de entrega aparecerá aqui.
                  </p>
                </div>
              ) : (
                <div className="divide-y divide-slate-100">
                  {campaignsHistory.map((item) => (
                    <div
                      key={item.id}
                      className="py-4 flex flex-col sm:flex-row sm:items-center justify-between gap-4 hover:bg-slate-50/50 -mx-4 px-4 rounded-xl transition"
                    >
                      <div className="space-y-1 max-w-xl">
                        <div className="flex flex-wrap items-center gap-2">
                          <strong className="text-sm font-extrabold text-slate-900">
                            {item.title}
                          </strong>
                          <span className="text-[10px] font-extrabold px-2 py-0.5 rounded-full bg-purple-50 text-purple-700 border border-purple-200">
                            {item.target_label || item.target}
                          </span>
                          <span className="text-[11px] text-slate-400">
                            {new Date(item.created_at).toLocaleString("pt-BR")}
                          </span>
                        </div>
                        <p className="text-xs text-slate-600 line-clamp-2 leading-relaxed">
                          {item.message_preview}
                        </p>
                      </div>

                      <div className="flex items-center gap-3 shrink-0">
                        <div className="text-right text-xs">
                          <span className="font-extrabold text-emerald-600 block">
                            ✅ {item.sent_count} entregues
                          </span>
                          {item.failed_count > 0 && (
                            <span className="font-bold text-rose-500 text-[11px] block">
                              ❌ {item.failed_count} falhas
                            </span>
                          )}
                        </div>

                        {item.full_message && (
                          <button
                            type="button"
                            onClick={() => {
                              setCampaignTitle(item.title);
                              setCampaignMessage(item.full_message || "");
                              showToast("Mensagem carregada no editor!");
                            }}
                            className="px-3 py-1.5 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-bold transition active:scale-95"
                          >
                            Reutilizar
                          </button>
                        )}
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        )}

        {/* MODAL: CRIAR / EDITAR MODELO PERSONALIZADO */}
        {showTemplateModal && (
          <div className="fixed inset-0 z-50 bg-slate-950/70 backdrop-blur-sm flex items-center justify-center p-4">
            <form
              onSubmit={handleSaveCustomTemplate}
              className="bg-white rounded-3xl max-w-lg w-full p-6 shadow-2xl space-y-4 max-h-[90vh] overflow-y-auto"
            >
              <div className="flex items-center justify-between">
                <div>
                  <h3 className="text-lg font-black text-slate-900">
                    {editingTemplateId ? "Editar Modelo de Mensagem" : "Criar Novo Modelo Rápido"}
                  </h3>
                  <p className="text-xs text-slate-500">
                    Salvo na sua conta para disparar em 1 clique sempre que precisar.
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => setShowTemplateModal(false)}
                  className="w-8 h-8 rounded-full bg-slate-100 flex items-center justify-center text-slate-500"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <div className="space-y-1">
                  <label className="text-xs font-extrabold text-slate-700 block">
                    Etiqueta / Tag *
                  </label>
                  <input
                    type="text"
                    required
                    maxLength={20}
                    placeholder="Ex: PROMOÇÃO, VIP"
                    value={tplTag}
                    onChange={(e) => setTplTag(e.target.value)}
                    className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-xs font-bold uppercase"
                  />
                </div>
                <div className="sm:col-span-2 space-y-1">
                  <label className="text-xs font-extrabold text-slate-700 block">
                    Título do Botão *
                  </label>
                  <input
                    type="text"
                    required
                    maxLength={45}
                    placeholder="Ex: Aviso de Black Friday / Suporte"
                    value={tplTitle}
                    onChange={(e) => setTplTitle(e.target.value)}
                    className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-xs font-bold"
                  />
                </div>
              </div>

              <div className="space-y-1.5">
                <div className="flex items-center justify-between">
                  <label className="text-xs font-extrabold text-slate-700">
                    Texto da Mensagem *
                  </label>
                  <div className="flex gap-1">
                    {["{nome_loja}", "{link_loja}", "{comissao}"].map((tag) => (
                      <button
                        key={tag}
                        type="button"
                        onClick={() => setTplMessage((prev) => `${prev}${prev ? " " : ""}${tag}`)}
                        className="px-2 py-0.5 rounded-md bg-purple-50 hover:bg-purple-100 text-purple-700 text-[10px] font-mono font-bold"
                      >
                        {tag}
                      </button>
                    ))}
                  </div>
                </div>
                <textarea
                  rows={6}
                  required
                  placeholder="Olá, *{nome_loja}*! ..."
                  value={tplMessage}
                  onChange={(e) => setTplMessage(e.target.value)}
                  className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-xs font-medium leading-relaxed"
                />
              </div>

              <div className="grid grid-cols-2 gap-2.5 pt-1">
                <button
                  type="button"
                  onClick={() => setShowTemplateModal(false)}
                  className="py-2.5 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 font-extrabold text-xs"
                >
                  Cancelar
                </button>
                <button
                  type="submit"
                  disabled={savingTemplate}
                  className="py-2.5 rounded-xl bg-purple-600 hover:bg-purple-700 text-white font-black text-xs flex items-center justify-center gap-1.5 disabled:opacity-60"
                >
                  <Check className="w-4 h-4" />
                  <span>{savingTemplate ? "Salvando..." : "Salvar Modelo"}</span>
                </button>
              </div>
            </form>
          </div>
        )}

        {/* ============================================================================== */}
        {/* ABA: WHATSAPP CENTRAL */}
        {/* ============================================================================== */}
        {activeTab === "whatsapp" && (
          <div className="space-y-6">
            <div className="bg-white rounded-3xl p-6 sm:p-7 border border-slate-200/70 shadow-sm shadow-slate-200/50 space-y-4">
              <div className="flex items-start justify-between gap-4">
                <div>
                  <span
                    className={`inline-flex items-center gap-1.5 text-[11px] font-extrabold uppercase px-3 py-1 rounded-full border ${
                      zapConnected
                        ? "bg-emerald-50 text-emerald-800 border-emerald-200"
                        : "bg-amber-50 text-amber-800 border-amber-200"
                    }`}
                  >
                    <span
                      className={`w-2 h-2 rounded-full ${
                        zapConnected ? "bg-emerald-500 animate-pulse" : "bg-amber-500"
                      }`}
                    />
                    {zapConnected
                      ? "Robô Central Conectado 24/7"
                      : "Aguardando Conexão do Aparelho"}
                  </span>
                  <h3 className="font-extrabold text-xl text-slate-900 mt-2 tracking-tight">
                    Robô Central de WhatsApp da Plataforma
                  </h3>
                  <p className="text-xs text-slate-500 mt-1 font-medium leading-relaxed max-w-2xl">
                    Este é o robô único do <strong>meufiadim</strong>. Todos os lojistas contam com este número para disparar as
                    cobranças de fiado com o Pix Copia e Cola diretamente para os clientes.
                  </p>
                </div>

                <div className="w-13 h-13 rounded-2xl bg-purple-50 text-purple-700 flex items-center justify-center shrink-0">
                  <Smartphone className="w-6 h-6 stroke-[2]" />
                </div>
              </div>

              {/* Status Conectado */}
              {zapConnected ? (
                <div className="p-6 bg-gradient-to-br from-emerald-50 via-emerald-50/60 to-teal-50 rounded-3xl border border-emerald-200/80 space-y-4">
                  <div className="flex items-center gap-3.5">
                    <div className="w-11 h-11 rounded-2xl bg-emerald-600 text-white flex items-center justify-center shadow-md shadow-emerald-600/30">
                      <CheckCircle2 className="w-6 h-6" />
                    </div>
                    <div>
                      <h4 className="font-extrabold text-base text-emerald-950">
                        O Robô Central está 100% Online e Operante!
                      </h4>
                      <p className="text-xs text-emerald-700 font-medium">
                        Disparos manuais e automáticos agendados para às 09:00 estão ativos para todas as lojas.
                      </p>
                    </div>
                  </div>

                  <div className="pt-2 flex flex-wrap gap-2.5">
                    <button
                      onClick={() => fetchZapStatus(true)}
                      className="px-4 py-2.5 bg-white hover:bg-emerald-100 text-emerald-800 border border-emerald-200 rounded-xl text-xs font-extrabold flex items-center gap-1.5 transition active:scale-95 shadow-xs"
                    >
                      <RefreshCw className="w-3.5 h-3.5" />
                      Atualizar Status
                    </button>
                    <button
                      onClick={handleDisconnectZap}
                      disabled={disconnectingZap}
                      className="px-4 py-2.5 bg-rose-50 hover:bg-rose-100 text-rose-700 border border-rose-200 rounded-xl text-xs font-extrabold flex items-center gap-1.5 transition active:scale-95"
                    >
                      {disconnectingZap ? "Desconectando..." : "Desconectar WhatsApp"}
                    </button>
                  </div>
                </div>
              ) : (
                /* Status Desconectado: Exibe QR Code */
                <div className="space-y-4">
                  {!zapConfigured && (
                    <div className="p-4 bg-amber-50 rounded-2xl border border-amber-200 text-xs text-amber-900 space-y-1">
                      <p className="font-extrabold">⚠️ Variável de Servidor Pendente</p>
                      <p>
                        Adicione a variável <code>ZAP_API_URL</code> nas Environment
                        Variables com a URL do seu serviço de mensagens.
                      </p>
                    </div>
                  )}

                  <div className="bg-slate-50 rounded-3xl p-6 sm:p-8 border border-slate-200/80 text-center space-y-4">
                    {zapLoading && !zapQR ? (
                      <div className="py-12 space-y-3">
                        <RefreshCw className="w-8 h-8 text-purple-600 animate-spin mx-auto" />
                        <p className="text-sm font-extrabold text-slate-800">
                          Gerando QR Code de Conexão...
                        </p>
                        <p className="text-xs text-slate-400">
                          Isso leva apenas alguns instantes.
                        </p>
                      </div>
                    ) : zapQR ? (
                      <div className="space-y-4">
                        <div className="inline-block bg-white p-4 rounded-3xl border border-slate-200/80 shadow-xl">
                          <img
                            src={zapQR}
                            alt="QR Code WhatsApp"
                            className="w-64 h-64 sm:w-72 sm:h-72 mx-auto rounded-2xl"
                          />
                        </div>
                        <div className="flex items-center justify-center gap-2">
                          <span className="w-2.5 h-2.5 rounded-full bg-emerald-500 animate-pulse" />
                          <p className="text-xs font-extrabold text-slate-700">
                            QR Code Ativo • Aponte a câmera do WhatsApp no celular oficial
                          </p>
                        </div>
                      </div>
                    ) : (
                      <div className="py-8 space-y-3">
                        <div className="w-16 h-16 rounded-3xl bg-purple-50 text-purple-600 flex items-center justify-center mx-auto shadow-xs">
                          <Smartphone className="w-8 h-8 animate-pulse" />
                        </div>
                        <div>
                          <p className="text-sm font-extrabold text-slate-800">
                            Aguardando geração do QR Code...
                          </p>
                          <p className="text-xs text-slate-400 max-w-sm mx-auto mt-0.5">
                            O robô oficial do WhatsApp está sendo consultado automaticamente.
                          </p>
                        </div>
                        {zapError && (
                          <div className="max-w-md mx-auto p-3 bg-rose-50 text-rose-700 border border-rose-200/80 rounded-2xl text-xs font-semibold text-center">
                            {zapError}
                          </div>
                        )}
                        <button
                          onClick={() => fetchZapStatus(true)}
                          className="inline-flex items-center gap-2 px-5 py-2.5 bg-gradient-to-r from-purple-600 to-indigo-600 hover:from-purple-500 hover:to-indigo-500 text-white rounded-xl text-xs font-extrabold shadow-md shadow-purple-600/25 active:scale-95 transition"
                        >
                          <RefreshCw className="w-3.5 h-3.5" />
                          Gerar QR Code Agora
                        </button>
                      </div>
                    )}

                    <div className="max-w-sm mx-auto text-left bg-white p-4 rounded-2xl border border-slate-200/60 shadow-xs space-y-2 text-xs text-slate-600">
                      <p className="font-extrabold text-slate-900 flex items-center gap-1.5">
                        <Smartphone className="w-4 h-4 text-purple-600" /> Como conectar:
                      </p>
                      <ol className="list-decimal list-inside space-y-1 font-medium text-slate-700">
                        <li>Abra o <strong>WhatsApp</strong> no celular oficial</li>
                        <li>Toque no menu (3 pontinhos ou Ajustes)</li>
                        <li>Selecione <strong>Aparelhos Conectados</strong></li>
                        <li>
                          Toque em <strong>Conectar Aparelho</strong> e aponte a câmera
                          para o QR Code acima
                        </li>
                      </ol>
                    </div>

                    <button
                      onClick={() => fetchZapStatus(true)}
                      className="inline-flex items-center gap-2 px-4 py-2 bg-slate-100 hover:bg-slate-200 text-slate-700 rounded-xl text-xs font-bold transition active:scale-95"
                    >
                      <RefreshCw className="w-3.5 h-3.5" /> Atualizar QR Code
                    </button>
                  </div>
                </div>
              )}
            </div>

            {/* Teste de Disparo em Tempo Real */}
            <div className="bg-white rounded-3xl p-6 sm:p-7 border border-slate-200/70 shadow-sm shadow-slate-200/50 space-y-4">
              <div>
                <h3 className="font-extrabold text-base text-slate-900">
                  Teste de Envio em Tempo Real
                </h3>
                <p className="text-xs text-slate-500 mt-0.5 font-medium">
                  Envie uma mensagem de teste para o seu próprio celular para comprovar que o robô central está entregando perfeitamente.
                </p>
              </div>

              <form onSubmit={handleSendTestMessage} className="space-y-3">
                <div className="flex flex-col sm:flex-row gap-3">
                  <input
                    type="tel"
                    placeholder="DDD + Número (ex: 31988887777 ou 11999998888)"
                    value={testPhone}
                    onChange={(e) => setTestPhone(e.target.value)}
                    disabled={!zapConnected || sendingTest}
                    className="flex-1 px-4 py-3 bg-slate-50 border border-slate-200/80 rounded-2xl text-xs sm:text-sm font-semibold text-slate-900 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-purple-500 focus:bg-white transition disabled:opacity-50"
                  />
                  <button
                    type="submit"
                    disabled={!zapConnected || sendingTest || !testPhone.trim()}
                    className="px-5 py-3 rounded-2xl bg-purple-600 hover:bg-purple-700 disabled:bg-slate-200 disabled:text-slate-400 text-white font-extrabold text-xs sm:text-sm flex items-center justify-center gap-2 transition active:scale-95 shadow-md shadow-purple-600/25 disabled:shadow-none"
                  >
                    <Send className="w-4 h-4" />
                    <span>
                      {sendingTest ? "Disparando..." : "Enviar Mensagem de Teste"}
                    </span>
                  </button>
                </div>

                {!zapConnected && (
                  <p className="text-xs text-amber-700 font-bold">
                    ⚠️ Conecte o WhatsApp no QR Code acima para liberar o teste.
                  </p>
                )}

                {testResult && (
                  <div
                    className={`p-3.5 rounded-2xl text-xs font-bold border ${
                      testResult.ok
                        ? "bg-emerald-50 text-emerald-800 border-emerald-200"
                        : "bg-rose-50 text-rose-800 border-rose-200"
                    }`}
                  >
                    {testResult.msg}
                  </div>
                )}
              </form>
            </div>
          </div>
        )}

        {/* ============================================================================== */}
        {/* ABA: FINANCEIRO -> COBRANÇAS DOS LOJISTAS (INFINITEPAY) */}
        {/* ============================================================================== */}
        {activeTab === "charges" && (
          <SuperAdminChargesTab
            stores={stores}
            onRefreshStores={loadPlatformData}
          />
        )}

        {/* ============================================================================== */}
        {/* ABA: FATURAS & COMISSÕES (EXCLUSIVO INFINITEPAY) */}
        {/* ============================================================================== */}
        {activeTab === "invoices" && (
          <div className="space-y-6">
            {/* Card Principal: Cobrar Comissões via InfinitePay */}
            <div className="bg-white p-6 sm:p-7 rounded-3xl border border-slate-200/70 shadow-sm shadow-slate-200/50 space-y-5">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div className="flex items-center gap-3">
                  <div className="w-12 h-12 rounded-2xl bg-gradient-to-br from-purple-600 to-indigo-600 text-white flex items-center justify-center shadow-md shadow-purple-500/25">
                    <CreditCard className="w-6 h-6 stroke-[2]" />
                  </div>
                  <div>
                    <div className="flex flex-wrap items-center gap-2">
                      <h3 className="text-lg font-extrabold text-slate-900">
                        Cobrança de Comissões via InfinitePay
                      </h3>
                      <span className="text-[10px] font-extrabold uppercase px-2 py-0.5 rounded-full bg-emerald-100 text-emerald-800 border border-emerald-200">
                        Baixa & Bloqueio Automático
                      </span>
                    </div>
                    <p className="text-xs text-slate-500 font-medium mt-0.5">
                      Recebimento exclusivo pela InfinitePay (Pix ou Cartão) com verificação oficial e bloqueio imediato para evitar inadimplência.
                    </p>
                  </div>
                </div>

                <button
                  onClick={() => setActiveTab("charges")}
                  className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-purple-50 hover:bg-purple-100 text-purple-700 text-xs font-extrabold border border-purple-200 transition shrink-0 self-start sm:self-auto"
                >
                  <CreditCard className="w-4 h-4" />
                  <span>Ir para Financeiro → Cobranças</span>
                </button>
              </div>

              {/* Lista de Lojistas com Comissão Acumulada */}
              <div className="divide-y divide-slate-100 border border-slate-200/70 rounded-2xl overflow-hidden">
                {stores.filter((s) => (s.metrics?.totalCommission || 0) > 0 || (s.metrics?.totalSales || 0) > 0).length === 0 ? (
                  <div className="py-10 text-center text-slate-400 text-xs font-medium">
                    Nenhuma loja possui comissão acumulada sobre vendas registradas até o momento.
                  </div>
                ) : (
                  stores
                    .filter((s) => (s.metrics?.totalCommission || 0) > 0 || (s.metrics?.totalSales || 0) > 0)
                    .map((s) => {
                      const comm = Number(s.metrics?.totalCommission || 0);
                      const isCharging = chargingCommissionStoreId === s.id;
                      return (
                        <div
                          key={s.id}
                          className="p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3 hover:bg-slate-50 transition"
                        >
                          <div>
                            <div className="flex items-center gap-2">
                              <span className="font-black text-sm text-slate-900">{s.name}</span>
                              <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-slate-100 text-slate-600">
                                Taxa {s.commission_rate}%
                                {Number(s.commission_rate) !== 10 && " (personalizada)"}
                              </span>
                              {s.status === "blocked" && (
                                <span className="text-[10px] font-black px-2 py-0.5 rounded-full bg-rose-100 text-rose-700">
                                  Bloqueada
                                </span>
                              )}
                            </div>
                            <p className="text-xs text-slate-500 mt-0.5">
                              Vendas registradas: <strong>{formatBRL(s.metrics?.totalSales || 0)}</strong> • Comissão calculada:{" "}
                              <strong className="text-purple-700">{formatBRL(comm)}</strong>
                            </p>
                          </div>

                          <button
                            disabled={comm < 1 || isCharging}
                            onClick={() => handleChargeCommissionInfinitePay(s)}
                            className="px-4 py-2.5 rounded-xl bg-purple-600 hover:bg-purple-700 disabled:bg-slate-200 disabled:text-slate-400 text-white text-xs font-black flex items-center justify-center gap-1.5 shadow-sm transition shrink-0"
                          >
                            <CreditCard className="w-3.5 h-3.5" />
                            <span>
                              {isCharging
                                ? "Gerando..."
                                : comm < 1
                                ? "Mínimo R$ 1,00"
                                : `Cobrar ${formatBRL(comm)} via InfinitePay`}
                            </span>
                          </button>
                        </div>
                      );
                    })
                )}
              </div>
            </div>

            {/* Faturas de Comissão */}
            <div className="bg-white p-6 sm:p-7 rounded-3xl border border-slate-200/70 shadow-sm shadow-slate-200/50 space-y-4">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                <div>
                  <h3 className="text-lg font-extrabold text-slate-900">
                    Faturas de Comissão Emitidas
                  </h3>
                  <p className="text-xs text-slate-500 font-medium mt-0.5">
                    Histórico de comissões cobradas dos lojistas sobre as vendas registradas.
                  </p>
                </div>

                <div className="flex items-center gap-3 text-xs bg-purple-50 p-3 rounded-2xl border border-purple-200/60 text-purple-950 font-bold">
                  <span>Comissão Arrecadada:</span>
                  <span className="text-sm font-extrabold text-purple-700">
                    {formatBRL(stats?.totalCommissionPaid ?? 0)}
                  </span>
                </div>
              </div>

              {invoices.length === 0 ? (
                <div className="py-12 text-center text-slate-400 text-xs">
                  Nenhuma fatura de comissão foi gerada ainda. As faturas são geradas ao fechamento dos ciclos semanais ou mensais das lojas.
                </div>
              ) : (
                <div className="divide-y divide-slate-100 overflow-hidden border border-slate-200/60 rounded-2xl">
                  {invoices.map((inv) => (
                    <div
                      key={inv.id}
                      className="p-4 flex flex-wrap items-center justify-between gap-3 hover:bg-slate-50 transition"
                    >
                      <div>
                        <p className="text-sm font-extrabold text-slate-900">
                          {inv.stores?.name || "Loja"}
                        </p>
                        <p className="text-xs text-slate-400 font-medium">
                          Período: {inv.period_start} até {inv.period_end}
                        </p>
                      </div>

                      <div className="flex items-center gap-4 text-xs">
                        <div>
                          <p className="text-[10px] text-slate-400 font-bold uppercase">
                            Vendas da Loja
                          </p>
                          <p className="font-extrabold text-slate-800">
                            {formatBRL(inv.total_sales)}
                          </p>
                        </div>

                        <div>
                          <p className="text-[10px] text-slate-400 font-bold uppercase">
                            Comissão Devida
                          </p>
                          <p className="font-extrabold text-purple-700">
                            {formatBRL(inv.commission_due)}
                          </p>
                        </div>

                        <span
                          className={`text-[10px] font-extrabold px-2.5 py-0.5 rounded-full ${
                            inv.status === "paid"
                              ? "bg-emerald-50 text-emerald-800 border border-emerald-200"
                              : "bg-amber-50 text-amber-800 border border-amber-200"
                          }`}
                        >
                          {inv.status === "paid" ? "Paga" : "Aberta"}
                        </span>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        )}
      </main>

      {/* ============================================================================== */}
      {/* MODAL 1: CADASTRAR NOVA LOJA */}
      {/* ============================================================================== */}
      {showCreateModal && (
        <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-xs flex items-center justify-center p-4 overflow-y-auto">
          <div className="bg-white rounded-[32px] p-6 sm:p-8 max-w-lg w-full shadow-2xl border border-slate-200 space-y-5 my-8">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-2xl bg-purple-50 text-purple-700 flex items-center justify-center">
                  <Store className="w-5 h-5 stroke-[2]" />
                </div>
                <div>
                  <h3 className="text-lg font-extrabold text-slate-900">
                    Cadastrar Nova Loja
                  </h3>
                  <p className="text-xs text-slate-400 font-medium">
                    Crie uma loja parceira e defina as credenciais de acesso do lojista
                  </p>
                </div>
              </div>
              <button
                onClick={() => setShowCreateModal(false)}
                className="p-2 text-slate-400 hover:text-slate-700 rounded-xl transition"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {createdCredentials ? (
              /* Sucesso: Exibe Credenciais Prontas para Enviar no WhatsApp */
              <div className="space-y-4">
                <div className="p-4 bg-emerald-50 rounded-2xl border border-emerald-200 space-y-2">
                  <div className="flex items-center gap-2 text-emerald-800 font-extrabold text-sm">
                    <CheckCircle2 className="w-4 h-4 text-emerald-600" />
                    Loja criada com sucesso!
                  </div>
                  <p className="text-xs text-emerald-700 font-medium">
                    Copie a mensagem abaixo e envie diretamente no WhatsApp do comerciante para que ele possa entrar no painel.
                  </p>
                </div>

                <div className="bg-slate-900 text-white p-4 rounded-2xl space-y-2 font-mono text-xs">
                  <p className="text-slate-400 font-bold">CREDENCIAIS DE ACESSO:</p>
                  <p>🏪 Loja: <span className="text-purple-300">{createdCredentials.storeName}</span></p>
                  <p suppressHydrationWarning>🔗 Vitrine: <span className="text-emerald-400">{typeof window !== "undefined" ? window.location.host : "meufiadimdigital.vercel.app"}/{createdCredentials.slug}</span></p>
                  <p>📧 E-mail: <span className="text-white font-bold">{createdCredentials.email}</span></p>
                  <p>🔑 Senha: <span className="text-amber-300 font-bold">{createdCredentials.password}</span></p>
                </div>

                <div className="flex items-center gap-3 pt-2">
                  <button
                    onClick={handleCopyCredentials}
                    className="flex-1 py-3 px-4 rounded-2xl bg-emerald-600 hover:bg-emerald-500 active:scale-95 text-white font-extrabold text-xs flex items-center justify-center gap-2 transition shadow-md shadow-emerald-600/25"
                  >
                    {copiedCredentials ? <Check className="w-4 h-4" /> : <Copy className="w-4 h-4" />}
                    <span>{copiedCredentials ? "Copiado para a Área de Transferência!" : "Copiar Dados de Acesso (WhatsApp)"}</span>
                  </button>

                  <button
                    onClick={() => setShowCreateModal(false)}
                    className="py-3 px-4 rounded-2xl bg-slate-100 hover:bg-slate-200 text-slate-700 font-extrabold text-xs transition"
                  >
                    Concluir
                  </button>
                </div>
              </div>
            ) : (
              /* Formulário de Cadastro */
              <form onSubmit={handleCreateStoreSubmit} className="space-y-4 text-xs">
                {/* Nome e Slug */}
                <div className="grid sm:grid-cols-2 gap-3">
                  <div className="space-y-1">
                    <label className="font-bold text-slate-700">Nome da Loja *</label>
                    <input
                      type="text"
                      placeholder="Ex: Mercadinho do Bairro"
                      value={createName}
                      onChange={(e) => handleNameChange(e.target.value)}
                      required
                      className="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-200 rounded-xl font-semibold text-slate-900 focus:outline-none focus:ring-2 focus:ring-purple-500 focus:bg-white transition"
                    />
                  </div>

                  <div className="space-y-1">
                    <label className="font-bold text-slate-700">Link da Vitrine (Slug) *</label>
                    <div className="flex items-center bg-slate-50 border border-slate-200 rounded-xl overflow-hidden focus-within:ring-2 focus-within:ring-purple-500 focus-within:bg-white">
                      <span className="pl-3 text-slate-400 font-bold">/</span>
                      <input
                        type="text"
                        placeholder="mercadinho-bairro"
                        value={createSlug}
                        onChange={(e) => setCreateSlug(e.target.value)}
                        required
                        className="w-full px-2 py-2.5 bg-transparent font-semibold text-slate-900 focus:outline-none"
                      />
                    </div>
                  </div>
                </div>

                {/* E-mail e Senha */}
                <div className="grid sm:grid-cols-2 gap-3">
                  <div className="space-y-1">
                    <label className="font-bold text-slate-700">E-mail do Lojista (Login) *</label>
                    <input
                      type="email"
                      placeholder="lojista@gmail.com"
                      value={createEmail}
                      onChange={(e) => setCreateEmail(e.target.value)}
                      required
                      className="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-200 rounded-xl font-semibold text-slate-900 focus:outline-none focus:ring-2 focus:ring-purple-500 focus:bg-white transition"
                    />
                  </div>

                  <div className="space-y-1">
                    <div className="flex items-center justify-between">
                      <label className="font-bold text-slate-700">Senha Inicial *</label>
                      <button
                        type="button"
                        onClick={() => setCreatePassword(generateRandomPassword())}
                        className="text-[10px] text-purple-600 font-extrabold hover:underline"
                      >
                        Gerar Automática
                      </button>
                    </div>
                    <div className="relative">
                      <input
                        type={showPassword ? "text" : "password"}
                        value={createPassword}
                        onChange={(e) => setCreatePassword(e.target.value)}
                        required
                        className="w-full pl-3.5 pr-9 py-2.5 bg-slate-50 border border-slate-200 rounded-xl font-mono font-bold text-slate-900 focus:outline-none focus:ring-2 focus:ring-purple-500 focus:bg-white transition"
                      />
                      <button
                        type="button"
                        onClick={() => setShowPassword(!showPassword)}
                        className="absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600"
                      >
                        {showPassword ? <EyeOff className="w-3.5 h-3.5" /> : <Eye className="w-3.5 h-3.5" />}
                      </button>
                    </div>
                  </div>
                </div>

                {/* WhatsApp e Pix */}
                <div className="grid sm:grid-cols-2 gap-3">
                  <div className="space-y-1">
                    <label className="font-bold text-slate-700">WhatsApp da Loja</label>
                    <input
                      type="tel"
                      placeholder="DDD + Número (ex: 31988887777)"
                      value={createWhatsapp}
                      onChange={(e) => setCreateWhatsapp(e.target.value)}
                      className="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-200 rounded-xl font-semibold text-slate-900 focus:outline-none focus:ring-2 focus:ring-purple-500 focus:bg-white transition"
                    />
                  </div>

                  <div className="space-y-1">
                    <label className="font-bold text-slate-700">Chave Pix do Lojista</label>
                    <input
                      type="text"
                      placeholder="CPF, CNPJ, Telefone ou E-mail"
                      value={createPixKey}
                      onChange={(e) => setCreatePixKey(e.target.value)}
                      className="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-200 rounded-xl font-semibold text-slate-900 focus:outline-none focus:ring-2 focus:ring-purple-500 focus:bg-white transition"
                    />
                  </div>
                </div>

                {/* Comissão e Ciclo */}
                <div className="grid sm:grid-cols-2 gap-3">
                  <div className="space-y-1">
                    <label className="font-bold text-slate-700">Taxa de Comissão (%)</label>
                    <input
                      type="number"
                      step="0.5"
                      value={createCommission}
                      onChange={(e) => setCreateCommission(e.target.value)}
                      className="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-200 rounded-xl font-semibold text-slate-900 focus:outline-none focus:ring-2 focus:ring-purple-500 focus:bg-white transition"
                    />
                  </div>

                  <div className="space-y-1">
                    <label className="font-bold text-slate-700">Ciclo de Cobrança</label>
                    <select
                      value={createCycle}
                      onChange={(e) => setCreateCycle(e.target.value as "weekly" | "monthly")}
                      className="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-200 rounded-xl font-semibold text-slate-900 focus:outline-none focus:ring-2 focus:ring-purple-500 focus:bg-white transition"
                    >
                      <option value="weekly">Semanal</option>
                      <option value="monthly">Mensal</option>
                    </select>
                  </div>
                </div>

                <div className="pt-2 flex items-center gap-3">
                  <button
                    type="button"
                    onClick={() => setShowCreateModal(false)}
                    className="flex-1 py-3 px-4 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 font-extrabold text-xs transition"
                  >
                    Cancelar
                  </button>
                  <button
                    type="submit"
                    disabled={creatingStore}
                    className="flex-1 py-3 px-4 rounded-xl bg-purple-600 hover:bg-purple-700 active:scale-95 disabled:bg-slate-300 text-white font-extrabold text-xs transition shadow-md shadow-purple-600/25"
                  >
                    {creatingStore ? "Criando Loja..." : "Cadastrar e Ativar Loja"}
                  </button>
                </div>
              </form>
            )}
          </div>
        </div>
      )}

      {/* ============================================================================== */}
      {/* MODAL 2: EDITAR LOJA COMPLETA */}
      {/* ============================================================================== */}
      {editingStore && (
        <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-xs flex items-center justify-center p-4 overflow-y-auto">
          <div className="bg-white rounded-[32px] p-6 sm:p-8 max-w-lg w-full shadow-2xl border border-slate-200 space-y-5 my-8">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-2xl bg-purple-50 text-purple-700 flex items-center justify-center">
                  <Pencil className="w-5 h-5 stroke-[2]" />
                </div>
                <div>
                  <h3 className="text-lg font-extrabold text-slate-900">
                    Editar Dados da Loja
                  </h3>
                  <p className="text-xs text-slate-400 font-medium">
                    {editingStore.name} ({editingStore.owner_email})
                  </p>
                </div>
              </div>
              <button
                onClick={() => setEditingStore(null)}
                className="p-2 text-slate-400 hover:text-slate-700 rounded-xl transition"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleSaveEditStore} className="space-y-4 text-xs">
              <div className="grid sm:grid-cols-2 gap-3">
                <div className="space-y-1">
                  <label className="font-bold text-slate-700">Nome da Loja</label>
                  <input
                    type="text"
                    value={editName}
                    onChange={(e) => setEditName(e.target.value)}
                    required
                    className="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-200 rounded-xl font-semibold text-slate-900 focus:outline-none focus:ring-2 focus:ring-purple-500 focus:bg-white transition"
                  />
                </div>

                <div className="space-y-1">
                  <label className="font-bold text-slate-700">Link da Vitrine (Slug)</label>
                  <input
                    type="text"
                    value={editSlug}
                    onChange={(e) => setEditSlug(e.target.value)}
                    required
                    className="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-200 rounded-xl font-semibold text-slate-900 focus:outline-none focus:ring-2 focus:ring-purple-500 focus:bg-white transition"
                  />
                </div>
              </div>

              <div className="grid sm:grid-cols-2 gap-3">
                <div className="space-y-1">
                  <label className="font-bold text-slate-700">WhatsApp da Loja</label>
                  <input
                    type="tel"
                    value={editWhatsapp}
                    onChange={(e) => setEditWhatsapp(e.target.value)}
                    className="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-200 rounded-xl font-semibold text-slate-900 focus:outline-none focus:ring-2 focus:ring-purple-500 focus:bg-white transition"
                  />
                </div>

                <div className="space-y-1">
                  <label className="font-bold text-slate-700">Chave Pix</label>
                  <input
                    type="text"
                    value={editPixKey}
                    onChange={(e) => setEditPixKey(e.target.value)}
                    className="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-200 rounded-xl font-semibold text-slate-900 focus:outline-none focus:ring-2 focus:ring-purple-500 focus:bg-white transition"
                  />
                </div>
              </div>

              <div className="grid sm:grid-cols-3 gap-3">
                <div className="space-y-1">
                  <label className="font-bold text-slate-700">Comissão (%)</label>
                  <input
                    type="number"
                    step="0.5"
                    value={editCommission}
                    onChange={(e) => setEditCommission(e.target.value)}
                    className="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-200 rounded-xl font-semibold text-slate-900 focus:outline-none focus:ring-2 focus:ring-purple-500 focus:bg-white transition"
                  />
                </div>

                <div className="space-y-1">
                  <label className="font-bold text-slate-700">Ciclo</label>
                  <select
                    value={editCycle}
                    onChange={(e) => setEditCycle(e.target.value as "weekly" | "monthly")}
                    className="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-200 rounded-xl font-semibold text-slate-900 focus:outline-none focus:ring-2 focus:ring-purple-500 focus:bg-white transition"
                  >
                    <option value="weekly">Semanal</option>
                    <option value="monthly">Mensal</option>
                  </select>
                </div>

                <div className="space-y-1">
                  <label className="font-bold text-slate-700">Status</label>
                  <select
                    value={editStatus}
                    onChange={(e) => setEditStatus(e.target.value as "active" | "blocked")}
                    className="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-200 rounded-xl font-semibold text-slate-900 focus:outline-none focus:ring-2 focus:ring-purple-500 focus:bg-white transition"
                  >
                    <option value="active">Ativa</option>
                    <option value="blocked">Bloqueada</option>
                  </select>
                </div>
              </div>

              <div className="pt-2 flex items-center gap-3">
                <button
                  type="button"
                  onClick={() => setEditingStore(null)}
                  className="flex-1 py-3 px-4 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 font-extrabold text-xs transition"
                >
                  Cancelar
                </button>
                <button
                  type="submit"
                  disabled={savingEdit}
                  className="flex-1 py-3 px-4 rounded-xl bg-purple-600 hover:bg-purple-700 active:scale-95 disabled:bg-slate-300 text-white font-extrabold text-xs transition shadow-md shadow-purple-600/25"
                >
                  {savingEdit ? "Salvando..." : "Salvar Alterações"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* ============================================================================== */}
      {/* MODAL 3: REDEFINIR SENHA DO LOJISTA */}
      {/* ============================================================================== */}
      {resetPasswordStore && (
        <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-3xl p-6 sm:p-7 max-w-md w-full shadow-2xl border border-slate-200 space-y-4">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-2xl bg-amber-50 text-amber-700 flex items-center justify-center">
                <KeyRound className="w-5 h-5 stroke-[2]" />
              </div>
              <div>
                <h3 className="text-lg font-extrabold text-slate-900">
                  Redefinir Senha do Lojista
                </h3>
                <p className="text-xs text-slate-400 font-medium">
                  {resetPasswordStore.owner_email || resetPasswordStore.name}
                </p>
              </div>
            </div>

            {passwordResetSuccess ? (
              <div className="space-y-4 text-xs">
                <div className="p-4 bg-emerald-50 rounded-2xl border border-emerald-200 text-emerald-800 space-y-1">
                  <p className="font-extrabold flex items-center gap-1.5">
                    <CheckCircle2 className="w-4 h-4 text-emerald-600" />
                    Nova senha aplicada com sucesso!
                  </p>
                  <p className="text-slate-600 font-mono pt-1 text-sm font-bold">
                    {passwordResetSuccess}
                  </p>
                </div>

                <button
                  onClick={() => {
                    navigator.clipboard.writeText(
                      `Olá! Sua nova senha de acesso ao painel do MeuFiadim é: ${passwordResetSuccess}\nLink: ${window.location.origin}/login`
                    );
                    showToast("Nova senha copiada para enviar no WhatsApp!");
                    setResetPasswordStore(null);
                  }}
                  className="w-full py-3 px-4 rounded-xl bg-purple-600 hover:bg-purple-700 text-white font-extrabold text-xs transition active:scale-95 flex items-center justify-center gap-2"
                >
                  <Copy className="w-4 h-4" />
                  Copiar Senha para Enviar no WhatsApp
                </button>
              </div>
            ) : (
              <form onSubmit={handleResetPasswordSubmit} className="space-y-4 text-xs">
                <div className="space-y-1">
                  <div className="flex items-center justify-between">
                    <label className="font-bold text-slate-700">Nova Senha</label>
                    <button
                      type="button"
                      onClick={() => setNewPassword(generateRandomPassword())}
                      className="text-[10px] text-purple-600 font-extrabold hover:underline"
                    >
                      Gerar Nova Senha
                    </button>
                  </div>
                  <input
                    type="text"
                    value={newPassword}
                    onChange={(e) => setNewPassword(e.target.value)}
                    required
                    className="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-200 rounded-xl font-mono font-bold text-slate-900 focus:outline-none focus:ring-2 focus:ring-purple-500 focus:bg-white transition"
                  />
                  <p className="text-[11px] text-slate-400">
                    O lojista poderá entrar no painel imediatamente com esta nova senha.
                  </p>
                </div>

                <div className="pt-2 flex items-center gap-3">
                  <button
                    type="button"
                    onClick={() => setResetPasswordStore(null)}
                    className="flex-1 py-3 px-4 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 font-extrabold text-xs transition"
                  >
                    Cancelar
                  </button>
                  <button
                    type="submit"
                    disabled={resettingPassword || !newPassword.trim()}
                    className="flex-1 py-3 px-4 rounded-xl bg-amber-600 hover:bg-amber-700 active:scale-95 disabled:bg-slate-300 text-white font-extrabold text-xs transition shadow-md shadow-amber-600/25"
                  >
                    {resettingPassword ? "Atualizando..." : "Aplicar Nova Senha"}
                  </button>
                </div>
              </form>
            )}
          </div>
        </div>
      )}

      {/* ============================================================================== */}
      {/* MODAL 4: CONFIRMAÇÃO DE EXCLUSÃO DE LOJA */}
      {/* ============================================================================== */}
      {deleteConfirmStore && (
        <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-3xl p-6 sm:p-7 max-w-md w-full shadow-2xl border border-slate-200 space-y-4">
            <div className="w-12 h-12 rounded-2xl bg-rose-50 text-rose-600 flex items-center justify-center">
              <Trash2 className="w-6 h-6 stroke-[2]" />
            </div>

            <div>
              <h3 className="text-lg font-extrabold text-slate-900">
                Excluir Loja Permanentemente?
              </h3>
              <p className="text-xs text-slate-500 mt-1 leading-relaxed">
                Você tem certeza que deseja excluir a loja{" "}
                <strong className="text-slate-800">{deleteConfirmStore.name}</strong> (
                <em>/{deleteConfirmStore.slug}</em>)? Esta ação apagará todos os produtos, fiados e vendas vinculados a ela.
              </p>
            </div>

            <div className="pt-2 flex items-center gap-3">
              <button
                onClick={() => setDeleteConfirmStore(null)}
                disabled={deleting}
                className="flex-1 py-3 px-4 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 font-extrabold text-xs transition"
              >
                Cancelar
              </button>
              <button
                onClick={handleDeleteStore}
                disabled={deleting}
                className="flex-1 py-3 px-4 rounded-xl bg-rose-600 hover:bg-rose-700 text-white font-extrabold text-xs transition shadow-md shadow-rose-600/20 active:scale-95 disabled:opacity-50"
              >
                {deleting ? "Excluindo..." : "Sim, Excluir Loja"}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* MODAL: CONFIRMAR DISPARO DE CAMPANHA EM MASSA */}
      {campaignConfirmOpen && (
        <div className="fixed inset-0 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-4 z-50">
          <div className="bg-white rounded-3xl p-6 sm:p-7 max-w-lg w-full border border-slate-100 shadow-2xl space-y-5 animate-in fade-in zoom-in-95">
            <div className="flex items-start gap-4">
              <div className="w-12 h-12 rounded-2xl bg-purple-100 text-purple-600 flex items-center justify-center shrink-0">
                <Megaphone className="w-6 h-6" />
              </div>
              <div className="space-y-1">
                <h3 className="text-base sm:text-lg font-extrabold text-slate-900">
                  Confirmar Disparo de Comunicado
                </h3>
                <p className="text-xs text-slate-500 leading-relaxed">
                  Você está prestes a disparar esta mensagem oficial para os lojistas cadastrados.
                </p>
              </div>
            </div>

            <div className="bg-slate-50 rounded-2xl p-4 border border-slate-200/80 space-y-2 text-xs">
              <div className="flex items-center justify-between pb-2 border-b border-slate-200">
                <span className="text-slate-500 font-medium">Público Selecionado:</span>
                <span className="font-extrabold text-purple-700 capitalize">
                  {campaignTarget === "all"
                    ? "Todas as Lojas"
                    : campaignTarget === "active"
                    ? "Lojas Ativas"
                    : campaignTarget === "blocked"
                    ? "Lojas Bloqueadas"
                    : campaignTarget === "selected"
                    ? targetStoreCount === 1
                      ? "1 Loja Selecionada"
                      : `${targetStoreCount} Lojas Selecionadas`
                    : "Ambiente de Teste"}
                </span>
              </div>
              <div className="flex items-center justify-between pb-2 border-b border-slate-200">
                <span className="text-slate-500 font-medium">Total de Destinatários:</span>
                <span className="font-extrabold text-slate-900">
                  {targetStoreCount} lojista(s)
                </span>
              </div>
              <div className="flex items-center justify-between">
                <span className="text-slate-500 font-medium">Intervalo de Segurança:</span>
                <span className="font-bold text-emerald-600">
                  1.8s por lojista (Proteção Anti-Spam)
                </span>
              </div>
            </div>

            <div className="bg-purple-50/50 rounded-2xl p-3.5 border border-purple-200/60 text-xs text-purple-900 max-h-36 overflow-y-auto leading-relaxed whitespace-pre-wrap font-sans">
              <strong>Prévia do Texto:</strong>
              <p className="mt-1 text-slate-700">{previewRenderedText}</p>
            </div>

            <div className="pt-2 flex items-center gap-3">
              <button
                type="button"
                onClick={() => setCampaignConfirmOpen(false)}
                disabled={sendingCampaign}
                className="flex-1 py-3 px-4 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 font-extrabold text-xs transition"
              >
                Cancelar
              </button>
              <button
                type="button"
                onClick={handleDispatchCampaign}
                disabled={sendingCampaign}
                className="flex-1 py-3 px-4 rounded-xl bg-purple-600 hover:bg-purple-700 text-white font-extrabold text-xs transition shadow-md shadow-purple-600/20 active:scale-95 disabled:opacity-50 flex items-center justify-center gap-2"
              >
                {sendingCampaign ? (
                  <>
                    <RefreshCw className="w-3.5 h-3.5 animate-spin" />
                    <span>Disparando mensagens...</span>
                  </>
                ) : (
                  <>
                    <SendHorizontal className="w-3.5 h-3.5" />
                    <span>Sim, Iniciar Disparo</span>
                  </>
                )}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* MODAL: RELATÓRIO DE RESULTADO DA CAMPANHA */}
      {campaignResult && (
        <div className="fixed inset-0 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-4 z-50">
          <div className="bg-white rounded-3xl p-6 sm:p-7 max-w-md w-full border border-slate-100 shadow-2xl space-y-5 animate-in fade-in zoom-in-95 text-center">
            <div className="w-14 h-14 rounded-2xl bg-emerald-100 text-emerald-600 flex items-center justify-center mx-auto">
              <CheckCircle2 className="w-8 h-8" />
            </div>

            <div className="space-y-1">
              <h3 className="text-lg font-extrabold text-slate-900">
                Disparo Concluído!
              </h3>
              <p className="text-xs text-slate-500 leading-relaxed">
                {campaignResult.msg || "O lote de comunicados foi processado com sucesso pelo robô oficial."}
              </p>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div className="p-3 bg-emerald-50 rounded-2xl border border-emerald-100">
                <span className="text-2xl font-extrabold text-emerald-600 block">
                  {campaignResult.sentCount || 0}
                </span>
                <span className="text-[11px] font-bold text-emerald-800 uppercase">
                  Entregues com Sucesso
                </span>
              </div>
              <div className="p-3 bg-slate-50 rounded-2xl border border-slate-200">
                <span className="text-2xl font-extrabold text-slate-700 block">
                  {campaignResult.failedCount || 0}
                </span>
                <span className="text-[11px] font-bold text-slate-500 uppercase">
                  Falhas de Envio
                </span>
              </div>
            </div>

            <button
              type="button"
              onClick={() => setCampaignResult(null)}
              className="w-full py-3.5 px-4 rounded-xl bg-purple-600 hover:bg-purple-700 text-white font-extrabold text-xs transition shadow-md shadow-purple-600/20 active:scale-95"
            >
              Concluir e Voltar
            </button>
          </div>
        </div>
      )}

      {/* MODAL: DESBLOQUEAR LOJA COM COBRANÇA PENDENTE */}
      {unblockChoiceModal && (
        <div className="fixed inset-0 bg-slate-950/70 backdrop-blur-xs flex items-center justify-center p-4 z-50">
          <div className="bg-white rounded-3xl p-6 sm:p-7 max-w-md w-full border border-slate-100 shadow-2xl space-y-5 animate-in fade-in zoom-in-95">
            <div className="flex items-start justify-between gap-3">
              <div className="flex items-center gap-3">
                <div className="w-11 h-11 rounded-2xl bg-amber-100 text-amber-700 flex items-center justify-center shrink-0">
                  <AlertCircle className="w-6 h-6" />
                </div>
                <div>
                  <h3 className="text-base font-black text-slate-900">
                    Desbloquear Loja com Pendência
                  </h3>
                  <p className="text-xs text-slate-500">
                    {unblockChoiceModal.storeName}
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setUnblockChoiceModal(null)}
                className="w-8 h-8 rounded-full bg-slate-100 flex items-center justify-center text-slate-500"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="p-3.5 rounded-2xl bg-amber-50 border border-amber-200 text-xs text-amber-900 leading-relaxed">
              Esta loja possui{" "}
              <strong>
                {unblockChoiceModal.pendingCount}{" "}
                {unblockChoiceModal.pendingCount === 1
                  ? "cobrança pendente"
                  : "cobranças pendentes"}
              </strong>{" "}
              no total de{" "}
              <strong>
                {(unblockChoiceModal.pendingTotalCents / 100).toLocaleString("pt-BR", {
                  style: "currency",
                  currency: "BRL",
                })}
              </strong>
              . Como deseja proceder ao liberar o acesso?
            </div>

            <div className="space-y-2.5">
              <button
                type="button"
                disabled={unblockingMode !== null}
                onClick={() => handleConfirmUnblockChoice("keep_charges")}
                className="w-full p-3.5 rounded-2xl bg-emerald-600 hover:bg-emerald-700 text-white text-left transition active:scale-[0.98] disabled:opacity-60"
              >
                <strong className="block text-xs font-black">
                  {unblockingMode === "keep_charges"
                    ? "Liberando..."
                    : "Liberar Acesso e Manter Cobrança Pendente"}
                </strong>
                <span className="block text-[11px] text-emerald-100 mt-0.5">
                  O lojista volta a operar agora, mas a cobrança continua em aberto para pagamento na InfinitePay.
                </span>
              </button>

              <button
                type="button"
                disabled={unblockingMode !== null}
                onClick={() => handleConfirmUnblockChoice("cancel_charges")}
                className="w-full p-3.5 rounded-2xl bg-purple-50 hover:bg-purple-100 border border-purple-200 text-purple-950 text-left transition active:scale-[0.98] disabled:opacity-60"
              >
                <strong className="block text-xs font-black">
                  {unblockingMode === "cancel_charges"
                    ? "Cancelando e Liberando..."
                    : "Cancelar Cobrança(s) Pendente(s) e Liberar"}
                </strong>
                <span className="block text-[11px] text-purple-700 mt-0.5">
                  Ideal para testes ou acordos quitados fora do sistema: cancela a pendência internamente e libera a loja.
                </span>
              </button>

              <button
                type="button"
                disabled={unblockingMode !== null}
                onClick={() => setUnblockChoiceModal(null)}
                className="w-full py-2.5 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-600 font-bold text-xs"
              >
                Manter Bloqueada
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
