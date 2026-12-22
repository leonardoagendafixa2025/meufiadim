"use client";

import { useEffect, useState } from "react";
import { Users, Plus, Loader2, ShieldCheck, KeyRound, UserX, UserCheck } from "lucide-react";
import { supabase } from "@/lib/supabase";

interface StaffMember {
  id: string;
  user_id: string;
  name: string;
  email: string;
  active: boolean;
  created_at: string;
}

export function StoreTeamCard() {
  const [staff, setStaff] = useState<StaffMember[]>([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [feedback, setFeedback] = useState<string | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");

  async function loadStaff() {
    try {
      const {
        data: { session },
      } = await supabase.auth.getSession();
      if (!session?.access_token) return;
      const res = await fetch("/api/store/staff", {
        headers: { Authorization: `Bearer ${session.access_token}` },
      });
      const data = await res.json();
      if (res.ok && data.ok) {
        setStaff(data.staff || []);
      }
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    loadStaff();
  }, []);

  async function handleCreate(e: React.FormEvent) {
    e.preventDefault();
    setSaving(true);
    setFeedback(null);
    setErrorMsg(null);
    try {
      const {
        data: { session },
      } = await supabase.auth.getSession();
      if (!session?.access_token) return;
      const res = await fetch("/api/store/staff", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${session.access_token}`,
        },
        body: JSON.stringify({ name, email, password }),
      });
      const data = await res.json();
      if (!res.ok) {
        setErrorMsg(data?.error || "Erro ao criar funcionário.");
        return;
      }
      setName("");
      setEmail("");
      setPassword("");
      setFeedback(data.message || "Funcionário criado!");
      await loadStaff();
    } finally {
      setSaving(false);
    }
  }

  async function handlePatch(staffId: string, payload: Record<string, any>) {
    setFeedback(null);
    setErrorMsg(null);
    const {
      data: { session },
    } = await supabase.auth.getSession();
    if (!session?.access_token) return;
    const res = await fetch("/api/store/staff", {
      method: "PATCH",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${session.access_token}`,
      },
      body: JSON.stringify({ staffId, ...payload }),
    });
    const data = await res.json();
    if (!res.ok) {
      setErrorMsg(data?.error || "Erro ao atualizar funcionário.");
      return;
    }
    setFeedback(data.message || "Atualizado!");
    await loadStaff();
  }

  function handleResetPassword(member: StaffMember) {
    const nextPass = window.prompt(`Nova senha para ${member.name} (mín. 6 caracteres):`);
    if (!nextPass) return;
    handlePatch(member.id, { newPassword: nextPass });
  }

  return (
    <div className="bg-white rounded-[32px] p-4 sm:p-6 border border-slate-200/70 shadow-sm space-y-4">
      <div>
        <h3 className="font-extrabold text-base sm:text-lg text-slate-900 flex items-center gap-2">
          <Users className="w-5 h-5 text-[#059669]" />
          Equipe (Acesso de Funcionários)
        </h3>
        <p className="text-xs text-slate-500 mt-0.5">
          Funcionários podem ver/avançar pedidos, consultar produtos, atualizar estoque e lançar vendas/fiado — sem acesso a relatórios, Pix, faturamento, baixas ou configurações.
        </p>
      </div>

      {/* Formulário de novo funcionário */}
      <form onSubmit={handleCreate} className="grid grid-cols-1 sm:grid-cols-4 gap-2.5">
        <input
          type="text"
          value={name}
          onChange={(e) => setName(e.target.value)}
          placeholder="Nome"
          required
          className="h-11 px-3 rounded-xl bg-slate-50 border border-slate-200 text-xs font-semibold outline-none focus:border-[#059669]"
        />
        <input
          type="email"
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          placeholder="E-mail de login"
          required
          className="h-11 px-3 rounded-xl bg-slate-50 border border-slate-200 text-xs font-semibold outline-none focus:border-[#059669]"
        />
        <input
          type="password"
          value={password}
          onChange={(e) => setPassword(e.target.value)}
          placeholder="Senha (mín. 6)"
          minLength={6}
          required
          className="h-11 px-3 rounded-xl bg-slate-50 border border-slate-200 text-xs font-semibold outline-none focus:border-[#059669]"
        />
        <button
          type="submit"
          disabled={saving}
          className="h-11 px-4 rounded-xl bg-[#059669] hover:bg-emerald-700 text-white font-extrabold text-xs inline-flex items-center justify-center gap-1.5 active:scale-95 transition"
        >
          {saving ? <Loader2 className="w-4 h-4 animate-spin" /> : <Plus className="w-4 h-4" />}
          <span>Adicionar</span>
        </button>
      </form>

      {errorMsg && (
        <p className="text-xs font-bold text-rose-700 bg-rose-50 border border-rose-200 p-3 rounded-xl">
          {errorMsg}
        </p>
      )}
      {feedback && (
        <p className="text-xs font-bold text-emerald-800 bg-emerald-50 border border-emerald-200 p-3 rounded-xl">
          {feedback}
        </p>
      )}

      {/* Lista de funcionários */}
      {loading ? (
        <div className="py-4 flex items-center justify-center gap-2 text-xs text-slate-400 font-bold">
          <Loader2 className="w-4 h-4 animate-spin text-[#059669]" />
          Carregando equipe...
        </div>
      ) : staff.length === 0 ? (
        <p className="text-xs text-slate-400 bg-slate-50 border border-dashed border-slate-200 p-4 rounded-2xl text-center">
          Nenhum funcionário cadastrado ainda.
        </p>
      ) : (
        <div className="space-y-2">
          {staff.map((m) => (
            <div
              key={m.id}
              className="p-3.5 rounded-2xl bg-slate-50 border border-slate-200/70 flex flex-wrap items-center justify-between gap-2.5 text-xs"
            >
              <div className="min-w-0">
                <div className="flex items-center gap-2">
                  <span className="font-extrabold text-slate-900 truncate">{m.name}</span>
                  <span
                    className={`px-2 py-0.5 rounded-full text-[10px] font-extrabold border ${
                      m.active
                        ? "bg-emerald-50 text-emerald-700 border-emerald-200"
                        : "bg-rose-50 text-rose-700 border-rose-200"
                    }`}
                  >
                    {m.active ? "Ativo" : "Desativado"}
                  </span>
                </div>
                <p className="text-[11px] text-slate-500 truncate">{m.email}</p>
              </div>

              <div className="flex items-center gap-1.5 shrink-0">
                <button
                  type="button"
                  onClick={() => handleResetPassword(m)}
                  className="px-3 py-2 min-h-[38px] rounded-xl bg-white border border-slate-200 hover:bg-slate-100 text-slate-700 font-bold inline-flex items-center gap-1"
                >
                  <KeyRound className="w-3.5 h-3.5" />
                  Senha
                </button>
                <button
                  type="button"
                  onClick={() => handlePatch(m.id, { active: !m.active })}
                  className={`px-3 py-2 min-h-[38px] rounded-xl font-bold inline-flex items-center gap-1 border ${
                    m.active
                      ? "bg-rose-50 text-rose-700 border-rose-200 hover:bg-rose-100"
                      : "bg-emerald-50 text-emerald-700 border-emerald-200 hover:bg-emerald-100"
                  }`}
                >
                  {m.active ? (
                    <>
                      <UserX className="w-3.5 h-3.5" />
                      Desativar
                    </>
                  ) : (
                    <>
                      <UserCheck className="w-3.5 h-3.5" />
                      Reativar
                    </>
                  )}
                </button>
              </div>
            </div>
          ))}
        </div>
      )}

      <p className="text-[11px] text-slate-400 flex items-center gap-1.5">
        <ShieldCheck className="w-3.5 h-3.5 text-[#059669]" />
        Bloqueio ativo no servidor e no banco (RLS). Ao desativar um funcionário, o acesso é encerrado imediatamente.
      </p>
    </div>
  );
}
