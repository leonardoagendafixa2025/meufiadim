"use client";

import { useEffect, useState } from "react";
import { MapPin, Loader2, CheckCircle2, Eye, Home } from "lucide-react";
import { supabase } from "@/lib/supabase";
import { cleanCep, fetchViaCep, formatCep } from "@/lib/viacep";
import { STORE_CATEGORIES } from "@/lib/geo";

export function StoreDirectoryCard() {
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [lookingUpCep, setLookingUpCep] = useState(false);
  const [feedback, setFeedback] = useState<string | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const [category, setCategory] = useState("Geral");
  const [cep, setCep] = useState("");
  const [street, setStreet] = useState("");
  const [addressNumber, setAddressNumber] = useState("");
  const [neighborhood, setNeighborhood] = useState("");
  const [city, setCity] = useState("");
  const [stateUf, setStateUf] = useState("");
  const [hideStreetAddress, setHideStreetAddress] = useState(false);
  const [showInDirectory, setShowInDirectory] = useState(false);
  const [hasCoords, setHasCoords] = useState(false);

  useEffect(() => {
    async function load() {
      try {
        const {
          data: { session },
        } = await supabase.auth.getSession();
        if (!session?.access_token) return;

        const res = await fetch("/api/store/profile", {
          headers: { Authorization: `Bearer ${session.access_token}` },
        });
        const data = await res.json();
        if (res.ok && data?.ok && data.profile) {
          const p = data.profile;
          setCategory(p.category || "Geral");
          setCep(p.cep ? formatCep(p.cep) : "");
          setStreet(p.street || "");
          setAddressNumber(p.address_number || "");
          setNeighborhood(p.neighborhood || "");
          setCity(p.city || "");
          setStateUf(p.state || "");
          setHideStreetAddress(Boolean(p.hide_street_address));
          setShowInDirectory(Boolean(p.show_in_directory));
          setHasCoords(p.latitude !== null && p.longitude !== null);
        }
      } finally {
        setLoading(false);
      }
    }
    load();
  }, []);

  async function handleCepChange(raw: string) {
    const formatted = formatCep(raw);
    setCep(formatted);
    const digits = cleanCep(raw);
    if (digits.length === 8) {
      setLookingUpCep(true);
      try {
        const via = await fetchViaCep(digits);
        if (via) {
          setStreet(via.logradouro || "");
          setNeighborhood(via.bairro || "");
          setCity(via.localidade || "");
          setStateUf((via.uf || "").toUpperCase());
        }
      } finally {
        setLookingUpCep(false);
      }
    }
  }

  async function handleSave(e: React.FormEvent) {
    e.preventDefault();
    setSaving(true);
    setFeedback(null);
    setErrorMsg(null);
    try {
      const {
        data: { session },
      } = await supabase.auth.getSession();
      if (!session?.access_token) {
        setErrorMsg("Sessão expirada. Faça login novamente.");
        return;
      }

      const res = await fetch("/api/store/profile", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${session.access_token}`,
        },
        body: JSON.stringify({
          category,
          cep,
          street,
          address_number: addressNumber,
          neighborhood,
          city,
          state: stateUf,
          hide_street_address: hideStreetAddress,
          show_in_directory: showInDirectory,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setErrorMsg(data?.error || "Erro ao salvar endereço.");
        return;
      }
      setHasCoords(Boolean(data.geocoded));
      setFeedback(data.message || "Configurações salvas!");
    } catch {
      setErrorMsg("Falha de conexão ao salvar.");
    } finally {
      setSaving(false);
    }
  }

  if (loading) {
    return (
      <div className="bg-white rounded-[32px] p-6 border border-slate-200/70 flex items-center justify-center gap-2 text-xs font-bold text-slate-400">
        <Loader2 className="w-4 h-4 animate-spin text-[#059669]" />
        <span>Carregando endereço e visibilidade...</span>
      </div>
    );
  }

  return (
    <form
      onSubmit={handleSave}
      className="bg-white rounded-[32px] p-5 sm:p-6 border border-slate-200/70 shadow-sm shadow-slate-200/40 space-y-4"
    >
      <div className="flex items-start justify-between gap-3">
        <div>
          <h3 className="font-extrabold text-base sm:text-lg text-slate-900 flex items-center gap-2">
            <MapPin className="w-5 h-5 text-[#059669]" />
            Endereço & Lista Pública de Lojas
          </h3>
          <p className="text-xs text-slate-500 mt-0.5">
            Informe seu CEP e categoria para aparecer na busca por proximidade da home do meufiadim.
          </p>
        </div>
        {hasCoords && (
          <span className="shrink-0 inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-emerald-50 text-emerald-700 border border-emerald-200 text-[10px] font-extrabold">
            <CheckCircle2 className="w-3 h-3" />
            GPS ok
          </span>
        )}
      </div>

      {/* Toggles de Visibilidade e Privacidade */}
      <div className="space-y-2.5">
        <label className="flex items-start gap-3 p-3.5 rounded-2xl bg-emerald-50/70 border border-emerald-200/80 cursor-pointer">
          <input
            type="checkbox"
            checked={showInDirectory}
            onChange={(e) => setShowInDirectory(e.target.checked)}
            className="mt-0.5 w-4 h-4 accent-[#059669] rounded"
          />
          <div className="text-xs">
            <span className="font-extrabold text-emerald-950 flex items-center gap-1.5">
              <Eye className="w-3.5 h-3.5 text-[#059669]" />
              Aparecer na lista de lojas do meufiadim
            </span>
            <span className="text-emerald-800/80 block mt-0.5">
              Quando ativado, clientes próximos poderão encontrar sua loja pela busca de CEP na página inicial.
            </span>
          </div>
        </label>

        <label className="flex items-start gap-3 p-3.5 rounded-2xl bg-slate-50 border border-slate-200/80 cursor-pointer">
          <input
            type="checkbox"
            checked={hideStreetAddress}
            onChange={(e) => setHideStreetAddress(e.target.checked)}
            className="mt-0.5 w-4 h-4 accent-[#059669] rounded"
          />
          <div className="text-xs">
            <span className="font-extrabold text-slate-900 flex items-center gap-1.5">
              <Home className="w-3.5 h-3.5 text-slate-600" />
              Atendo em casa (mostrar só bairro e cidade)
            </span>
            <span className="text-slate-500 block mt-0.5">
              Por privacidade, o card público nunca exibe rua, número, telefone ou chave Pix.
            </span>
          </div>
        </label>
      </div>

      {/* Campos de Categoria e Endereço */}
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
        <div>
          <label className="font-bold text-slate-700 block mb-1">Categoria</label>
          <select
            value={category}
            onChange={(e) => setCategory(e.target.value)}
            className="w-full h-11 px-3 rounded-xl bg-slate-50 border border-slate-200 focus:border-[#059669] focus:bg-white font-semibold text-slate-800 outline-none"
          >
            {STORE_CATEGORIES.map((cat) => (
              <option key={cat} value={cat}>
                {cat}
              </option>
            ))}
          </select>
        </div>

        <div>
          <label className="font-bold text-slate-700 block mb-1">
            CEP {lookingUpCep && <span className="text-[#059669]">(buscando...)</span>}
          </label>
          <input
            type="text"
            inputMode="numeric"
            maxLength={9}
            value={cep}
            onChange={(e) => handleCepChange(e.target.value)}
            placeholder="00000-000"
            className="w-full h-11 px-3 rounded-xl bg-slate-50 border border-slate-200 focus:border-[#059669] focus:bg-white font-bold text-slate-800 outline-none"
          />
        </div>

        <div className="sm:col-span-2 grid grid-cols-3 gap-2.5">
          <div className="col-span-2">
            <label className="font-bold text-slate-700 block mb-1">Rua / Avenida</label>
            <input
              type="text"
              value={street}
              onChange={(e) => setStreet(e.target.value)}
              placeholder="Ex: Rua das Flores"
              className="w-full h-11 px-3 rounded-xl bg-slate-50 border border-slate-200 focus:border-[#059669] focus:bg-white font-medium text-slate-800 outline-none"
            />
          </div>
          <div>
            <label className="font-bold text-slate-700 block mb-1">Número</label>
            <input
              type="text"
              value={addressNumber}
              onChange={(e) => setAddressNumber(e.target.value)}
              placeholder="123"
              className="w-full h-11 px-3 rounded-xl bg-slate-50 border border-slate-200 focus:border-[#059669] focus:bg-white font-medium text-slate-800 outline-none"
            />
          </div>
        </div>

        <div>
          <label className="font-bold text-slate-700 block mb-1">Bairro</label>
          <input
            type="text"
            value={neighborhood}
            onChange={(e) => setNeighborhood(e.target.value)}
            placeholder="Centro"
            className="w-full h-11 px-3 rounded-xl bg-slate-50 border border-slate-200 focus:border-[#059669] focus:bg-white font-medium text-slate-800 outline-none"
          />
        </div>

        <div className="grid grid-cols-3 gap-2">
          <div className="col-span-2">
            <label className="font-bold text-slate-700 block mb-1">Cidade</label>
            <input
              type="text"
              value={city}
              onChange={(e) => setCity(e.target.value)}
              placeholder="Belo Horizonte"
              className="w-full h-11 px-3 rounded-xl bg-slate-50 border border-slate-200 focus:border-[#059669] focus:bg-white font-medium text-slate-800 outline-none"
            />
          </div>
          <div>
            <label className="font-bold text-slate-700 block mb-1">UF</label>
            <input
              type="text"
              maxLength={2}
              value={stateUf}
              onChange={(e) => setStateUf(e.target.value.toUpperCase())}
              placeholder="MG"
              className="w-full h-11 px-2 text-center rounded-xl bg-slate-50 border border-slate-200 focus:border-[#059669] focus:bg-white font-bold text-slate-800 outline-none"
            />
          </div>
        </div>
      </div>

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

      <button
        type="submit"
        disabled={saving}
        className="w-full sm:w-auto px-6 py-3 rounded-2xl bg-[#059669] hover:bg-emerald-700 text-white font-extrabold text-xs sm:text-sm inline-flex items-center justify-center gap-2 shadow-md shadow-emerald-600/20 active:scale-[0.98] transition"
      >
        {saving && <Loader2 className="w-4 h-4 animate-spin" />}
        <span>{saving ? "Salvando..." : "Salvar endereço e visibilidade"}</span>
      </button>
    </form>
  );
}
