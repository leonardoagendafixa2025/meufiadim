"use client";

import { useEffect, useState } from "react";
import {
  BookOpen,
  Calendar,
  Check,
  Clock,
  Copy,
  Loader2,
  QrCode,
  AlertCircle,
} from "lucide-react";
import { formatBRL } from "@/lib/whatsapp";

interface FiadoHistoryItem {
  id: string;
  total_amount: number;
  payment_method: string;
  description?: string | null;
  created_at: string;
}

interface FiadoPaymentItem {
  id: string;
  amount: number;
  method: string;
  pix_code: string | null;
  status: "pending" | "confirmed" | "rejected";
  created_at: string;
}

interface MyFiadoPanelProps {
  storeId: string;
  customerId: string;
  customerPhone: string;
  brandColor?: string;
}

export function MyFiadoPanel({
  storeId,
  customerId,
  customerPhone,
  brandColor = "#059669",
}: MyFiadoPanelProps) {
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [balance, setBalance] = useState(0);
  const [creditLimit, setCreditLimit] = useState(0);
  const [creditProfile, setCreditProfile] = useState<{
    score: number;
    tier: string;
    availableCredit: number | null;
    isOverLimit: boolean;
  } | null>(null);
  const [dueDate, setDueDate] = useState<string | null>(null);
  const [hasPixKey, setHasPixKey] = useState(false);
  const [history, setHistory] = useState<FiadoHistoryItem[]>([]);
  const [payments, setPayments] = useState<FiadoPaymentItem[]>([]);

  const [payAmountInput, setPayAmountInput] = useState("");
  const [generating, setGenerating] = useState(false);
  const [generatedPix, setGeneratedPix] = useState<{ code: string; amount: number } | null>(null);
  const [copied, setCopied] = useState(false);
  const [actionError, setActionError] = useState<string | null>(null);

  async function loadFiado() {
    setLoading(true);
    setError(null);
    try {
      const res = await fetch(
        `/api/store/customer/fiado?storeId=${encodeURIComponent(
          storeId
        )}&customerId=${encodeURIComponent(customerId)}&phone=${encodeURIComponent(
          customerPhone
        )}`
      );
      const data = await res.json();
      if (!res.ok || !data.ok) {
        throw new Error(data?.error || "Não foi possível carregar seu fiado.");
      }
      setBalance(Number(data.balance || 0));
      setCreditLimit(Number(data.creditLimit || 0));
      setCreditProfile(data.creditProfile || null);
      setDueDate(data.dueDate || null);
      setHasPixKey(Boolean(data.hasPixKey));
      setHistory(data.history || []);
      setPayments(data.payments || []);
      if (Number(data.balance || 0) > 0) {
        setPayAmountInput(Number(data.balance).toFixed(2));
      }
    } catch (err: any) {
      setError(err?.message || "Erro de conexão ao consultar fiado.");
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    loadFiado();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [storeId, customerId]);

  async function handleGeneratePix() {
    const parsed = Number(payAmountInput.replace(",", "."));
    if (!Number.isFinite(parsed) || parsed <= 0) {
      setActionError("Digite um valor válido para pagar.");
      return;
    }
    setGenerating(true);
    setActionError(null);
    try {
      const res = await fetch("/api/store/customer/fiado", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          storeId,
          customerId,
          phone: customerPhone,
          amount: parsed,
        }),
      });
      const data = await res.json();
      if (!res.ok || !data.ok) {
        throw new Error(data?.error || "Não foi possível gerar o Pix.");
      }
      setGeneratedPix({ code: data.pixCode, amount: Number(data.payment.amount) });
      setPayments((prev) => [data.payment, ...prev]);
    } catch (err: any) {
      setActionError(err?.message || "Erro ao gerar Pix.");
    } finally {
      setGenerating(false);
    }
  }

  function handleCopyPix(code: string) {
    try {
      navigator.clipboard.writeText(code);
      setCopied(true);
      setTimeout(() => setCopied(false), 2500);
    } catch {}
  }

  if (loading) {
    return (
      <div className="py-10 flex flex-col items-center justify-center text-center">
        <Loader2 className="w-7 h-7 animate-spin text-[#059669] mb-2" />
        <p className="text-xs font-bold text-slate-400">Carregando seu fiado...</p>
      </div>
    );
  }

  if (error) {
    return (
      <div className="p-4 rounded-2xl bg-rose-50 border border-rose-200 text-rose-700 text-xs font-semibold text-center space-y-2">
        <AlertCircle className="w-5 h-5 mx-auto text-rose-500" />
        <p>{error}</p>
        <button onClick={loadFiado} className="underline font-bold">
          Tentar novamente
        </button>
      </div>
    );
  }

  const formattedDue = dueDate
    ? new Date(`${dueDate}T12:00:00`).toLocaleDateString("pt-BR")
    : null;

  return (
    <div className="space-y-4">
      {/* Resumo de Saldo */}
      <div className="p-4 rounded-2xl bg-amber-50/70 dark:bg-amber-950/30 border border-amber-200/80 dark:border-amber-800/60 space-y-3">
        <div className="flex items-start justify-between gap-2">
          <div>
            <span className="text-[10px] font-black uppercase tracking-wider text-amber-700 dark:text-amber-400 flex items-center gap-1">
              <BookOpen className="w-3.5 h-3.5" />
              Saldo em aberto nesta loja
            </span>
            <p className="text-2xl font-black text-slate-900 dark:text-white mt-0.5">
              {formatBRL(balance)}
            </p>
          </div>
          {formattedDue && (
            <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-white dark:bg-slate-900 border border-amber-200 text-[11px] font-extrabold text-amber-800 dark:text-amber-300">
              <Calendar className="w-3 h-3" />
              Vence {formattedDue}
            </span>
          )}
        </div>

        {(creditLimit > 0 || creditProfile) && (
          <div className="grid grid-cols-3 gap-2 pt-2 border-t border-amber-200/60 dark:border-amber-800/40 text-[11px]">
            <div className="bg-white/80 dark:bg-slate-900/80 rounded-xl p-2 border border-amber-200/50">
              <span className="text-[10px] text-slate-500 block font-semibold">Limite</span>
              <strong className="text-slate-900 dark:text-white font-black">
                {creditLimit > 0 ? formatBRL(creditLimit) : "Livre"}
              </strong>
            </div>
            <div className="bg-white/80 dark:bg-slate-900/80 rounded-xl p-2 border border-amber-200/50">
              <span className="text-[10px] text-slate-500 block font-semibold">Disponível</span>
              <strong
                className={`font-black ${
                  creditProfile?.isOverLimit ? "text-rose-600" : "text-emerald-600"
                }`}
              >
                {creditLimit > 0
                  ? formatBRL(Math.max(0, creditLimit - balance))
                  : "Consulte"}
              </strong>
            </div>
            <div className="bg-white/80 dark:bg-slate-900/80 rounded-xl p-2 border border-amber-200/50">
              <span className="text-[10px] text-slate-500 block font-semibold">Score</span>
              <strong className="text-slate-900 dark:text-white font-black">
                {creditProfile ? `${creditProfile.score} (${creditProfile.tier})` : "—"}
              </strong>
            </div>
          </div>
        )}

        {balance > 0 && hasPixKey && (
          <div className="pt-2 border-t border-amber-200/60 dark:border-amber-800/40 space-y-2.5">
            <div className="flex items-center gap-2">
              <div className="flex-1">
                <label className="text-[10px] font-bold text-slate-600 dark:text-slate-300 block mb-1">
                  Valor para pagar (tudo ou parte)
                </label>
                <input
                  type="text"
                  inputMode="decimal"
                  value={payAmountInput}
                  onChange={(e) => {
                    setPayAmountInput(e.target.value);
                    setActionError(null);
                  }}
                  placeholder={balance.toFixed(2)}
                  className="w-full h-10 px-3 rounded-xl bg-white dark:bg-slate-900 border border-amber-200 dark:border-amber-700 text-sm font-black text-slate-900 dark:text-white outline-none"
                />
              </div>
              <button
                type="button"
                disabled={generating}
                onClick={handleGeneratePix}
                style={{ backgroundColor: brandColor }}
                className="mt-4 h-10 px-4 rounded-xl text-white font-extrabold text-xs inline-flex items-center gap-1.5 shadow-sm active:scale-95 transition shrink-0"
              >
                {generating ? (
                  <Loader2 className="w-3.5 h-3.5 animate-spin" />
                ) : (
                  <QrCode className="w-3.5 h-3.5" />
                )}
                <span>Gerar Pix</span>
              </button>
            </div>

            {actionError && (
              <p className="text-[11px] font-bold text-rose-700">{actionError}</p>
            )}

            {generatedPix && (
              <div className="p-3 rounded-xl bg-white dark:bg-slate-900 border border-emerald-200 dark:border-emerald-800 space-y-2">
                <div className="flex items-center justify-between text-xs font-extrabold text-emerald-800 dark:text-emerald-300">
                  <span>Pix Copia e Cola ({formatBRL(generatedPix.amount)})</span>
                  <span className="text-[10px] px-2 py-0.5 rounded-full bg-amber-100 text-amber-800">
                    Aguardando confirmação
                  </span>
                </div>
                <p className="text-[10px] font-mono text-slate-600 dark:text-slate-300 bg-slate-50 dark:bg-slate-800 p-2 rounded-lg break-all line-clamp-2">
                  {generatedPix.code}
                </p>
                <button
                  type="button"
                  onClick={() => handleCopyPix(generatedPix.code)}
                  className="w-full py-2 rounded-xl bg-[#059669] hover:bg-emerald-700 text-white font-extrabold text-xs flex items-center justify-center gap-1.5 transition active:scale-95"
                >
                  {copied ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
                  <span>{copied ? "Código Pix Copiado!" : "Copiar Código Pix"}</span>
                </button>
                <p className="text-[10px] text-slate-500 text-center">
                  O saldo baixa assim que o lojista confirmar o recebimento.
                </p>
              </div>
            )}
          </div>
        )}

        {balance > 0 && !hasPixKey && (
          <p className="text-[11px] font-semibold text-amber-800 dark:text-amber-300">
            Esta loja ainda não cadastrou chave Pix. Combine o pagamento direto com o lojista.
          </p>
        )}

        {balance <= 0 && (
          <p className="text-xs font-bold text-emerald-700 dark:text-emerald-400">
            Tudo em dia! Você não possui dívidas em aberto nesta loja. ✅
          </p>
        )}
      </div>

      {/* Pagamentos gerados / Aguardando confirmação */}
      {payments.length > 0 && (
        <div className="space-y-2">
          <h4 className="text-xs font-black uppercase tracking-wider text-slate-400">
            Pagamentos enviados
          </h4>
          {payments.map((p) => (
            <div
              key={p.id}
              className="p-3 rounded-2xl bg-white dark:bg-slate-900 border border-slate-100 dark:border-slate-800 flex items-center justify-between gap-2 text-xs"
            >
              <div>
                <p className="font-extrabold text-slate-800 dark:text-slate-100">
                  {formatBRL(p.amount)} • {p.method}
                </p>
                <p className="text-[10px] text-slate-400">
                  {new Date(p.created_at).toLocaleDateString("pt-BR")}
                </p>
              </div>
              <span
                className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-[10px] font-extrabold border ${
                  p.status === "confirmed"
                    ? "bg-emerald-50 text-emerald-700 border-emerald-200"
                    : p.status === "rejected"
                    ? "bg-rose-50 text-rose-700 border-rose-200"
                    : "bg-amber-50 text-amber-800 border-amber-200"
                }`}
              >
                <Clock className="w-3 h-3" />
                {p.status === "confirmed"
                  ? "Confirmado"
                  : p.status === "rejected"
                  ? "Recusado"
                  : "Aguardando confirmação"}
              </span>
            </div>
          ))}
        </div>
      )}

      {/* Histórico de compras no fiado */}
      <div className="space-y-2">
        <h4 className="text-xs font-black uppercase tracking-wider text-slate-400">
          Histórico no fiado ({history.length})
        </h4>
        {history.length === 0 ? (
          <p className="text-xs text-slate-400 bg-slate-50 dark:bg-slate-800/50 p-3.5 rounded-2xl text-center">
            Nenhuma compra anotada no fiado nesta loja ainda.
          </p>
        ) : (
          <div className="space-y-2">
            {history.map((h) => (
              <div
                key={h.id}
                className="p-3 rounded-2xl bg-white dark:bg-slate-900 border border-slate-100 dark:border-slate-800 flex items-center justify-between gap-2 text-xs"
              >
                <div className="min-w-0">
                  <p className="font-bold text-slate-800 dark:text-slate-100 truncate">
                    {h.description || "Compra no fiado"}
                  </p>
                  <p className="text-[10px] text-slate-400">
                    {new Date(h.created_at).toLocaleDateString("pt-BR")}
                  </p>
                </div>
                <span className="font-black text-amber-700 dark:text-amber-400 shrink-0">
                  {formatBRL(h.total_amount)}
                </span>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
