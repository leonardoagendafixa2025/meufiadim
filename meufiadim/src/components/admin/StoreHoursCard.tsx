"use client";

import { useEffect, useState } from "react";
import { Clock, Plus, Trash2, Loader2, RotateCcw, Calendar } from "lucide-react";
import { supabase } from "@/lib/supabase";
import {
  DAY_KEYS,
  DAY_LABELS,
  DEFAULT_STORE_HOURS_CONFIG,
  type DayKey,
  type StoreHoursConfig,
} from "@/lib/store-hours";

export function StoreHoursCard() {
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [config, setConfig] = useState<StoreHoursConfig>(DEFAULT_STORE_HOURS_CONFIG);
  const [statusInfo, setStatusInfo] = useState<{
    isOpen: boolean;
    mode: string;
    nextOpenLabel: string | null;
  }>({ isOpen: true, mode: "manual", nextOpenLabel: null });
  const [newHolidayDate, setNewHolidayDate] = useState("");
  const [newHolidayLabel, setNewHolidayLabel] = useState("");
  const [feedback, setFeedback] = useState<string | null>(null);

  async function loadHours() {
    try {
      const {
        data: { session },
      } = await supabase.auth.getSession();
      if (!session?.access_token) return;
      const res = await fetch("/api/store/status", {
        headers: { Authorization: `Bearer ${session.access_token}` },
      });
      const data = await res.json();
      if (res.ok && data.ok) {
        setConfig(data.hours_config || DEFAULT_STORE_HOURS_CONFIG);
        setStatusInfo({
          isOpen: Boolean(data.is_open),
          mode: data.mode || "manual",
          nextOpenLabel: data.next_open_label || null,
        });
      }
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    loadHours();
  }, []);

  async function postUpdate(payload: Record<string, any>, successMsg?: string) {
    setSaving(true);
    setFeedback(null);
    try {
      const {
        data: { session },
      } = await supabase.auth.getSession();
      if (!session?.access_token) return;
      const res = await fetch("/api/store/status", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${session.access_token}`,
        },
        body: JSON.stringify(payload),
      });
      const data = await res.json();
      if (res.ok && data.ok) {
        setConfig(data.hours_config || config);
        setStatusInfo({
          isOpen: Boolean(data.is_open),
          mode: data.mode || "manual",
          nextOpenLabel: data.next_open_label || null,
        });
        setFeedback(successMsg || data.message || "Horários atualizados!");
      }
    } finally {
      setSaving(false);
    }
  }

  function updateDay(day: DayKey, updater: (prev: StoreHoursConfig["weekly"][DayKey]) => StoreHoursConfig["weekly"][DayKey]) {
    setConfig((prev) => ({
      ...prev,
      weekly: {
        ...prev.weekly,
        [day]: updater(prev.weekly[day]),
      },
    }));
  }

  function addHoliday() {
    if (!newHolidayDate) return;
    setConfig((prev) => ({
      ...prev,
      holidays: [
        ...(prev.holidays || []).filter((h) => h.date !== newHolidayDate),
        { date: newHolidayDate, label: newHolidayLabel.trim() || "Folga/feriado", closed: true },
      ].sort((a, b) => a.date.localeCompare(b.date)),
    }));
    setNewHolidayDate("");
    setNewHolidayLabel("");
  }

  if (loading) {
    return (
      <div className="bg-white rounded-[32px] p-6 border border-slate-200/70 flex items-center justify-center gap-2 text-xs font-bold text-slate-400">
        <Loader2 className="w-4 h-4 animate-spin text-[#059669]" />
        <span>Carregando horários...</span>
      </div>
    );
  }

  return (
    <div className="bg-white rounded-[32px] p-4 sm:p-6 border border-slate-200/70 shadow-sm space-y-4">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h3 className="font-extrabold text-base sm:text-lg text-slate-900 flex items-center gap-2">
            <Clock className="w-5 h-5 text-[#059669]" />
            Horário Automático de Funcionamento
          </h3>
          <p className="text-xs text-slate-500 mt-0.5">
            Fuso America/Sao_Paulo. Aceita múltiplos intervalos e horários que passam da meia-noite (ex: 18:00 às 02:00).
          </p>
        </div>

        <span
          className={`px-3 py-1 rounded-full text-xs font-extrabold border ${
            statusInfo.isOpen
              ? "bg-emerald-50 text-emerald-700 border-emerald-200"
              : "bg-rose-50 text-rose-700 border-rose-200"
          }`}
        >
          {statusInfo.isOpen ? "Aberta agora" : statusInfo.nextOpenLabel || "Fechada"}
        </span>
      </div>

      {/* Ativar horário automático */}
      <label className="flex items-center gap-3 p-3.5 rounded-2xl bg-emerald-50/70 border border-emerald-200/80 cursor-pointer text-xs">
        <input
          type="checkbox"
          checked={config.enabled}
          onChange={(e) => setConfig((prev) => ({ ...prev, enabled: e.target.checked }))}
          className="w-4 h-4 accent-[#059669]"
        />
        <span className="font-extrabold text-emerald-950">
          Ativar abertura e fechamento automáticos pela agenda
        </span>
      </label>

      {/* Botões rápidos de override */}
      <div className="flex flex-wrap gap-2">
        <button
          type="button"
          disabled={saving}
          onClick={() => postUpdate({ action: "override_open" }, "Loja aberta manualmente até a próxima mudança!")}
          className="px-4 py-2.5 min-h-[44px] rounded-xl bg-[#059669] hover:bg-emerald-700 text-white font-extrabold text-xs transition active:scale-95"
        >
          Abrir agora
        </button>
        <button
          type="button"
          disabled={saving}
          onClick={() => postUpdate({ action: "override_closed" }, "Loja fechada manualmente até a próxima mudança!")}
          className="px-4 py-2.5 min-h-[44px] rounded-xl bg-rose-600 hover:bg-rose-700 text-white font-extrabold text-xs transition active:scale-95"
        >
          Fechar agora
        </button>
        {config.override && (
          <button
            type="button"
            disabled={saving}
            onClick={() => postUpdate({ action: "reset_auto" }, "Voltou ao horário automático!")}
            className="px-4 py-2.5 min-h-[44px] rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-800 font-extrabold text-xs inline-flex items-center gap-1.5 transition"
          >
            <RotateCcw className="w-3.5 h-3.5" />
            Voltar ao automático
          </button>
        )}
      </div>

      {/* Agenda por dia */}
      <div className="space-y-2.5">
        {DAY_KEYS.map((day) => {
          const d = config.weekly[day] || { closed: true, intervals: [] };
          return (
            <div
              key={day}
              className="p-3 rounded-2xl bg-slate-50 border border-slate-200/70 space-y-2 text-xs"
            >
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span className="font-extrabold text-slate-800">{DAY_LABELS[day]}</span>
                <div className="flex items-center gap-3">
                  <label className="flex items-center gap-1.5 font-semibold text-slate-600 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={d.closed}
                      onChange={(e) =>
                        updateDay(day, (prev) => ({
                          ...prev,
                          closed: e.target.checked,
                          intervals:
                            !e.target.checked && prev.intervals.length === 0
                              ? [{ open: "08:00", close: "18:00" }]
                              : prev.intervals,
                        }))
                      }
                      className="accent-[#059669]"
                    />
                    Fechado
                  </label>
                  {!d.closed && (
                    <button
                      type="button"
                      onClick={() =>
                        updateDay(day, (prev) => ({
                          ...prev,
                          intervals: [...prev.intervals, { open: "18:00", close: "22:00" }],
                        }))
                      }
                      className="inline-flex items-center gap-1 text-[#059669] font-extrabold hover:underline"
                    >
                      <Plus className="w-3.5 h-3.5" />
                      Intervalo
                    </button>
                  )}
                </div>
              </div>

              {!d.closed && (
                <div className="space-y-1.5">
                  {d.intervals.map((iv, idx) => (
                    <div key={idx} className="flex items-center gap-2">
                      <input
                        type="time"
                        value={iv.open}
                        onChange={(e) =>
                          updateDay(day, (prev) => ({
                            ...prev,
                            intervals: prev.intervals.map((x, i) =>
                              i === idx ? { ...x, open: e.target.value } : x
                            ),
                          }))
                        }
                        className="h-10 px-2.5 rounded-xl bg-white border border-slate-200 font-bold text-slate-800"
                      />
                      <span className="text-slate-400 font-bold">até</span>
                      <input
                        type="time"
                        value={iv.close}
                        onChange={(e) =>
                          updateDay(day, (prev) => ({
                            ...prev,
                            intervals: prev.intervals.map((x, i) =>
                              i === idx ? { ...x, close: e.target.value } : x
                            ),
                          }))
                        }
                        className="h-10 px-2.5 rounded-xl bg-white border border-slate-200 font-bold text-slate-800"
                      />
                      {d.intervals.length > 1 && (
                        <button
                          type="button"
                          onClick={() =>
                            updateDay(day, (prev) => ({
                              ...prev,
                              intervals: prev.intervals.filter((_, i) => i !== idx),
                            }))
                          }
                          className="p-2 text-slate-400 hover:text-rose-600 rounded-lg"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      )}
                    </div>
                  ))}
                </div>
              )}
            </div>
          );
        })}
      </div>

      {/* Folgas e feriados */}
      <div className="space-y-2 pt-2 border-t border-slate-100">
        <p className="text-xs font-extrabold text-slate-800 flex items-center gap-1.5">
          <Calendar className="w-4 h-4 text-[#059669]" />
          Folgas e feriados
        </p>
        <div className="flex flex-col sm:flex-row gap-2">
          <input
            type="date"
            value={newHolidayDate}
            onChange={(e) => setNewHolidayDate(e.target.value)}
            className="h-10 px-3 rounded-xl bg-slate-50 border border-slate-200 text-xs font-bold"
          />
          <input
            type="text"
            value={newHolidayLabel}
            onChange={(e) => setNewHolidayLabel(e.target.value)}
            placeholder="Motivo (ex: Natal, Folga)"
            className="flex-1 h-10 px-3 rounded-xl bg-slate-50 border border-slate-200 text-xs font-medium"
          />
          <button
            type="button"
            onClick={addHoliday}
            className="h-10 px-4 rounded-xl bg-slate-900 text-white font-extrabold text-xs shrink-0"
          >
            Adicionar
          </button>
        </div>
        {(config.holidays || []).length > 0 && (
          <div className="flex flex-wrap gap-2 pt-1">
            {config.holidays.map((h) => (
              <span
                key={h.date}
                className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-amber-50 border border-amber-200 text-amber-900 text-[11px] font-bold"
              >
                {h.date.split("-").reverse().join("/")} {h.label ? `• ${h.label}` : ""}
                <button
                  type="button"
                  onClick={() =>
                    setConfig((prev) => ({
                      ...prev,
                      holidays: prev.holidays.filter((x) => x.date !== h.date),
                    }))
                  }
                  className="hover:text-rose-600"
                >
                  ×
                </button>
              </span>
            ))}
          </div>
        )}
      </div>

      {feedback && (
        <p className="text-xs font-bold text-emerald-800 bg-emerald-50 border border-emerald-200 p-3 rounded-xl">
          {feedback}
        </p>
      )}

      <button
        type="button"
        disabled={saving}
        onClick={() => postUpdate({ hours_config: config }, "Agenda de horários salva!")}
        className="w-full sm:w-auto px-6 py-3 min-h-[44px] rounded-2xl bg-[#059669] hover:bg-emerald-700 text-white font-extrabold text-xs sm:text-sm inline-flex items-center justify-center gap-2 shadow-md shadow-emerald-600/20 active:scale-[0.98] transition"
      >
        {saving && <Loader2 className="w-4 h-4 animate-spin" />}
        <span>{saving ? "Salvando..." : "Salvar horários e folgas"}</span>
      </button>
    </div>
  );
}
