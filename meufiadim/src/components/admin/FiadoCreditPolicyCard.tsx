"use client";

import React, { useState } from "react";
import {
  ShieldCheck,
  ShieldAlert,
  ChevronDown,
  ChevronUp,
  CheckCircle2,
  Lock,
} from "lucide-react";
import { supabase } from "@/lib/supabase";
import {
  DEFAULT_FIADO_CREDIT_POLICY,
  type FiadoCreditPolicy,
} from "@/lib/store-features";

interface FiadoCreditPolicyCardProps {
  policy: FiadoCreditPolicy;
  onPolicySaved: (next: FiadoCreditPolicy) => void;
  overLimitCount: number;
  overdueCount: number;
}

export function FiadoCreditPolicyCard({
  policy,
  onPolicySaved,
  overLimitCount,
  overdueCount,
}: FiadoCreditPolicyCardProps) {
  const [expanded, setExpanded] = useState(false);
  const [saving, setSaving] = useState(false);
  const [localPolicy, setLocalPolicy] = useState<FiadoCreditPolicy>(policy);
  const [feedback, setFeedback] = useState<string | null>(null);

  async function savePolicy(next: FiadoCreditPolicy) {
    setLocalPolicy(next);
    setSaving(true);
    setFeedback(null);
    try {
      const {
        data: { session },
      } = await supabase.auth.getSession();
      if (!session?.access_token) return;
      const res = await fetch("/api/fiado/billing", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${session.access_token}`,
        },
        body: JSON.stringify({ creditPolicy: next }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Erro ao salvar política.");
      const saved = data.creditPolicy || DEFAULT_FIADO_CREDIT_POLICY;
      setLocalPolicy(saved);
      onPolicySaved(saved);
      setFeedback("Trava de crédito atualizada!");
    } catch (err: any) {
      alert(err?.message || "Erro ao salvar política de crédito.");
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="bg-white rounded-[28px] border border-slate-200/70 shadow-sm shadow-slate-200/40 overflow-hidden">
      <div
        onClick={() => setExpanded((prev) => !prev)}
        className="p-4 sm:p-5 flex items-center justify-between gap-3 cursor-pointer hover:bg-slate-50/70 transition"
      >
        <div className="flex items-center gap-3 min-w-0">
          <div
            className={`w-10 h-10 rounded-2xl flex items-center justify-center shrink-0 ${
              localPolicy.enforceCreditLimit
                ? "bg-slate-900 text-emerald-400"
                : "bg-slate-100 text-slate-500"
            }`}
          >
            {localPolicy.enforceCreditLimit ? (
              <ShieldCheck className="w-5 h-5" />
            ) : (
              <ShieldAlert className="w-5 h-5" />
            )}
          </div>
          <div className="min-w-0">
            <div className="flex items-center gap-2 flex-wrap">
              <h3 className="font-extrabold text-sm text-slate-900 truncate">
                Score & Trava Automática de Limite
              </h3>
              <span
                className={`text-[10px] font-black uppercase px-2 py-0.5 rounded-full ${
                  localPolicy.enforceCreditLimit
                    ? "bg-emerald-100 text-emerald-700"
                    : "bg-slate-100 text-slate-500"
                }`}
              >
                {localPolicy.enforceCreditLimit ? "Trava Ativa" : "Somente Aviso"}
              </span>
              {overLimitCount > 0 && (
                <span className="text-[10px] font-black px-2 py-0.5 rounded-full bg-rose-100 text-rose-700">
                  {overLimitCount} no limite
                </span>
              )}
              {overdueCount > 0 && (
                <span className="text-[10px] font-black px-2 py-0.5 rounded-full bg-amber-100 text-amber-800">
                  {overdueCount} vencido(s)
                </span>
              )}
            </div>
            <p className="text-[11px] text-slate-500 font-medium truncate">
              Impede novas compras no fiado na vitrine e no balcão ao estourar o limite
            </p>
          </div>
        </div>

        <button
          type="button"
          aria-label="Expandir política de crédito"
          className="p-2 rounded-xl text-slate-400 hover:text-slate-700"
        >
          {expanded ? <ChevronUp className="w-4 h-4" /> : <ChevronDown className="w-4 h-4" />}
        </button>
      </div>

      {expanded && (
        <div className="px-4 sm:px-5 pb-5 pt-2 border-t border-slate-100 space-y-3">
          <label className="flex items-center justify-between p-3.5 rounded-2xl bg-slate-50 border border-slate-200/70 cursor-pointer">
            <div>
              <span className="text-xs font-extrabold text-slate-900 flex items-center gap-1.5">
                <Lock className="w-3.5 h-3.5 text-emerald-600" />
                Travar automaticamente ao estourar o limite (R$ &gt; 0)
              </span>
              <span className="text-[11px] text-slate-500">
                Bloqueia pedidos no Fiado na vitrine e alerta no balcão se passar do limite
              </span>
            </div>
            <input
              type="checkbox"
              disabled={saving}
              checked={localPolicy.enforceCreditLimit}
              onChange={(e) =>
                savePolicy({ ...localPolicy, enforceCreditLimit: e.target.checked })
              }
              className="w-5 h-5 accent-emerald-600 rounded cursor-pointer"
            />
          </label>

          <label className="flex items-center justify-between p-3.5 rounded-2xl bg-slate-50 border border-slate-200/70 cursor-pointer">
            <div>
              <span className="text-xs font-extrabold text-slate-900 block">
                Travar novo fiado com parcela/saldo vencido
              </span>
              <span className="text-[11px] text-slate-500">
                Se o cliente estiver atrasado na data combinada, só libera Pix, Cartão ou Dinheiro
              </span>
            </div>
            <input
              type="checkbox"
              disabled={saving}
              checked={localPolicy.blockOverdueFiado}
              onChange={(e) =>
                savePolicy({ ...localPolicy, blockOverdueFiado: e.target.checked })
              }
              className="w-5 h-5 accent-emerald-600 rounded cursor-pointer"
            />
          </label>

          <label className="flex items-center justify-between p-3.5 rounded-2xl bg-slate-50 border border-slate-200/70 cursor-pointer">
            <div>
              <span className="text-xs font-extrabold text-slate-900 block">
                Exigir limite aprovado (&gt; R$ 0) para comprar no fiado
              </span>
              <span className="text-[11px] text-slate-500">
                Clientes novos (limite R$ 0) só podem comprar à vista até você liberar limite
              </span>
            </div>
            <input
              type="checkbox"
              disabled={saving}
              checked={localPolicy.blockZeroLimit}
              onChange={(e) =>
                savePolicy({ ...localPolicy, blockZeroLimit: e.target.checked })
              }
              className="w-5 h-5 accent-emerald-600 rounded cursor-pointer"
            />
          </label>

          {feedback && (
            <div className="p-3 rounded-2xl bg-emerald-50 border border-emerald-200 text-emerald-800 text-xs font-bold flex items-center gap-2">
              <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
              <span>{feedback}</span>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
