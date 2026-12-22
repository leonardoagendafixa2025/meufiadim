"use client";

import { useEffect, useState } from "react";
import {
  CreditCard,
  Loader2,
  CheckCircle2,
  ExternalLink,
  ShieldCheck,
  AlertCircle,
} from "lucide-react";
import { supabase } from "@/lib/supabase";

export function StorePaymentsCard() {
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [testing, setTesting] = useState(false);
  const [handle, setHandle] = useState("");
  const [enabled, setEnabled] = useState(false);
  const [confirmPassword, setConfirmPassword] = useState("");
  const [testUrl, setTestUrl] = useState<string | null>(null);
  const [feedback, setFeedback] = useState<string | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  useEffect(() => {
    async function load() {
      try {
        const {
          data: { session },
        } = await supabase.auth.getSession();
        if (!session?.access_token) return;
        const res = await fetch("/api/store/payments", {
          headers: { Authorization: `Bearer ${session.access_token}` },
        });
        const data = await res.json();
        if (res.ok && data.ok) {
          setHandle(data.infinitepay_handle || "");
          setEnabled(Boolean(data.infinitepay_enabled));
        }
      } finally {
        setLoading(false);
      }
    }
    load();
  }, []);

  async function handleSave(e: React.FormEvent) {
    e.preventDefault();
    setErrorMsg(null);
    setFeedback(null);
    if (!confirmPassword) {
      setErrorMsg("Digite sua senha atual para confirmar a alteração da InfiniteTag.");
      return;
    }
    setSaving(true);
    try {
      const {
        data: { session },
      } = await supabase.auth.getSession();
      if (!session?.access_token) return;
      const res = await fetch("/api/store/payments", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${session.access_token}`,
        },
        body: JSON.stringify({
          infinitepay_handle: handle,
          infinitepay_enabled: enabled,
          currentPassword: confirmPassword,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setErrorMsg(data?.error || "Erro ao salvar InfiniteTag.");
        return;
      }
      setHandle(data.infinitepay_handle || "");
      setEnabled(Boolean(data.infinitepay_enabled));
      setConfirmPassword("");
      setFeedback(data.message || "Configuração de pagamento atualizada!");
    } finally {
      setSaving(false);
    }
  }

  async function handleTestLink() {
    setTesting(true);
    setErrorMsg(null);
    setTestUrl(null);
    try {
      const {
        data: { session },
      } = await supabase.auth.getSession();
      if (!session?.access_token) return;
      const res = await fetch("/api/store/payments/test", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${session.access_token}`,
        },
        body: JSON.stringify({ handle }),
      });
      const data = await res.json();
      if (!res.ok) {
        setErrorMsg(data?.error || "Não foi possível gerar o link de teste.");
        return;
      }
      setTestUrl(data.checkoutUrl);
    } finally {
      setTesting(false);
    }
  }

  if (loading) {
    return (
      <div className="bg-white rounded-[32px] p-6 border border-slate-200/70 flex items-center justify-center gap-2 text-xs text-slate-400 font-bold">
        <Loader2 className="w-4 h-4 animate-spin text-[#059669]" />
        Carregando pagamentos...
      </div>
    );
  }

  return (
    <div className="bg-white rounded-[32px] p-4 sm:p-6 border border-slate-200/70 shadow-sm space-y-4">
      <div>
        <h3 className="font-extrabold text-base sm:text-lg text-slate-900 flex items-center gap-2">
          <CreditCard className="w-5 h-5 text-[#059669]" />
          Pagamentos (Sua InfiniteTag)
        </h3>
        <p className="text-xs text-slate-500 mt-0.5">
          Opcional: informe sua InfiniteTag para receber pedidos e fiado direto na sua conta InfinitePay. Sem ela, o Pix Copia e Cola continua ativo normalmente.
        </p>
      </div>

      {/* Passo a passo curto */}
      <div className="p-3.5 rounded-2xl bg-slate-50 border border-slate-200/70 text-xs text-slate-600 space-y-1">
        <p className="font-extrabold text-slate-800">Como obter sua InfiniteTag:</p>
        <ol className="list-decimal list-inside space-y-0.5 text-[11px]">
          <li>Baixe o app da <strong>InfinitePay</strong> e crie sua conta gratuita.</li>
          <li>No perfil, copie sua <strong>InfiniteTag</strong> (ex.: <code>$sualoja</code>).</li>
          <li>Cole abaixo, teste o link e ative. O dinheiro cai direto na sua conta.</li>
        </ol>
      </div>

      <form onSubmit={handleSave} className="space-y-3 text-xs">
        <label className="flex items-center gap-3 p-3 rounded-2xl bg-emerald-50/70 border border-emerald-200/80 cursor-pointer">
          <input
            type="checkbox"
            checked={enabled}
            onChange={(e) => setEnabled(e.target.checked)}
            className="w-4 h-4 accent-[#059669]"
          />
          <span className="font-extrabold text-emerald-950">
            Ativar checkout InfinitePay com minha tag própria
          </span>
        </label>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <div>
            <label className="font-bold text-slate-700 block mb-1">
              InfiniteTag (com ou sem $)
            </label>
            <input
              type="text"
              value={handle}
              onChange={(e) => setHandle(e.target.value)}
              placeholder="$sualoja"
              className="w-full h-11 px-3 rounded-xl bg-slate-50 border border-slate-200 focus:border-[#059669] focus:bg-white font-bold text-slate-800 outline-none"
            />
          </div>
          <div>
            <label className="font-bold text-slate-700 block mb-1">
              Confirme sua senha atual (segurança)
            </label>
            <input
              type="password"
              value={confirmPassword}
              onChange={(e) => setConfirmPassword(e.target.value)}
              placeholder="Sua senha de dono"
              className="w-full h-11 px-3 rounded-xl bg-slate-50 border border-slate-200 focus:border-[#059669] focus:bg-white font-semibold text-slate-800 outline-none"
            />
          </div>
        </div>

        {errorMsg && (
          <p className="text-xs font-bold text-rose-700 bg-rose-50 border border-rose-200 p-3 rounded-xl flex items-center gap-2">
            <AlertCircle className="w-4 h-4 shrink-0" />
            {errorMsg}
          </p>
        )}
        {feedback && (
          <p className="text-xs font-bold text-emerald-800 bg-emerald-50 border border-emerald-200 p-3 rounded-xl flex items-center gap-2">
            <CheckCircle2 className="w-4 h-4 shrink-0" />
            {feedback}
          </p>
        )}

        <div className="flex flex-wrap gap-2">
          <button
            type="submit"
            disabled={saving}
            className="px-5 py-2.5 min-h-[44px] rounded-xl bg-[#059669] hover:bg-emerald-700 text-white font-extrabold text-xs inline-flex items-center gap-2 transition active:scale-95"
          >
            {saving && <Loader2 className="w-4 h-4 animate-spin" />}
            <span>Salvar InfiniteTag</span>
          </button>

          <button
            type="button"
            disabled={testing || !handle.trim()}
            onClick={handleTestLink}
            className="px-4 py-2.5 min-h-[44px] rounded-xl bg-slate-900 hover:bg-slate-800 text-white font-extrabold text-xs inline-flex items-center gap-2 disabled:opacity-50 transition active:scale-95"
          >
            {testing && <Loader2 className="w-4 h-4 animate-spin" />}
            <span>Testar (R$ 1,00)</span>
          </button>
        </div>
      </form>

      {testUrl && (
        <div className="p-3.5 rounded-2xl bg-emerald-50 border border-emerald-200 text-xs space-y-1.5">
          <p className="font-extrabold text-emerald-900">
            Link de teste gerado! Abra e confira se o nome do recebedor é o seu:
          </p>
          <a
            href={testUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-1.5 font-extrabold text-[#059669] hover:underline"
          >
            Abrir link de teste (R$ 1,00)
            <ExternalLink className="w-3.5 h-3.5" />
          </a>
        </div>
      )}

      <p className="text-[11px] text-slate-400 flex items-center gap-1.5">
        <ShieldCheck className="w-3.5 h-3.5 text-[#059669]" />
        Exclusivo do dono da loja. Cada alteração exige senha e fica registrada na auditoria.
      </p>
    </div>
  );
}
