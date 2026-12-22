"use client";

import { useEffect, useState, useCallback } from "react";
import Link from "next/link";
import {
  MapPin,
  Search,
  LocateFixed,
  Loader2,
  Store as StoreIcon,
  Bike,
  Clock,
  AlertCircle,
  X,
  ChevronRight,
  Heart,
  Package,
} from "lucide-react";
import { cleanCep, formatCep } from "@/lib/viacep";
import { formatBRL } from "@/lib/whatsapp";

interface PublicStoreCard {
  id: string;
  slug: string;
  name: string;
  logo_url: string | null;
  primary_color: string;
  category: string;
  neighborhood: string | null;
  city: string | null;
  state: string | null;
  is_open: boolean;
  distance_km: number | null;
  distance_label: string | null;
  delivers: boolean | null;
  delivery_fee: number | null;
  delivery_estimate: string | null;
  only_pickup: boolean;
  min_order: number | null;
  payment_methods?: string[];
}

interface PublicProductResult {
  id: string;
  name: string;
  category: string | null;
  price: number;
  stock: number | null;
  available: boolean;
  image_url: string | null;
  store: {
    id: string;
    slug: string;
    name: string;
    primary_color: string;
    is_open: boolean;
  };
}

const STORAGE_KEY_CEP = "meufiadim_last_cep";
const STORAGE_KEY_FAVS = "meufiadim_favorite_stores";

export function NearbyStoresSection() {
  const [cepInput, setCepInput] = useState("");
  const [activeCep, setActiveCep] = useState("");
  const [geoCoords, setGeoCoords] = useState<{ lat: number; lng: number } | null>(null);
  const [locationLabel, setLocationLabel] = useState<string | null>(null);

  const [searchMode, setSearchMode] = useState<"lojas" | "produtos">("lojas");
  const [searchQuery, setSearchQuery] = useState("");
  const [productQuery, setProductQuery] = useState("");
  const [productResults, setProductResults] = useState<PublicProductResult[]>([]);
  const [loadingProducts, setLoadingProducts] = useState(false);
  const [favoriteIds, setFavoriteIds] = useState<string[]>([]);
  const [selectedCategory, setSelectedCategory] = useState("Todas");
  const [openNowOnly, setOpenNowOnly] = useState(false);
  const [deliversOnly, setDeliversOnly] = useState(false);

  const [stores, setStores] = useState<PublicStoreCard[]>([]);
  const [categories, setCategories] = useState<string[]>([]);
  const [page, setPage] = useState(1);
  const [hasMore, setHasMore] = useState(false);
  const [total, setTotal] = useState(0);

  const [loading, setLoading] = useState(true);
  const [loadingMore, setLoadingMore] = useState(false);
  const [locating, setLocating] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const fetchStores = useCallback(
    async (opts: {
      pageNum: number;
      append?: boolean;
      cep?: string;
      coords?: { lat: number; lng: number } | null;
      q?: string;
      category?: string;
      openNow?: boolean;
      delivers?: boolean;
    }) => {
      if (opts.append) setLoadingMore(true);
      else setLoading(true);
      setErrorMsg(null);

      try {
        const params = new URLSearchParams();
        params.set("page", String(opts.pageNum));
        params.set("limit", "12");

        if (opts.cep) params.set("cep", cleanCep(opts.cep));
        else if (opts.coords) {
          params.set("lat", String(opts.coords.lat));
          params.set("lng", String(opts.coords.lng));
        }

        if (opts.q && opts.q.trim()) params.set("q", opts.q.trim());
        if (opts.category && opts.category !== "Todas") params.set("category", opts.category);
        if (opts.openNow) params.set("openNow", "1");
        if (opts.delivers) params.set("deliversOnly", "1");

        const res = await fetch(`/api/stores/nearby?${params.toString()}`);
        const data = await res.json();

        if (!res.ok || !data.ok) {
          setErrorMsg(data?.error || "Não foi possível buscar lojas agora.");
          if (!opts.append) {
            setStores([]);
            setHasMore(false);
            setTotal(0);
          }
          return;
        }

        setStores((prev) => (opts.append ? [...prev, ...(data.stores || [])] : data.stores || []));
        setCategories(data.categories || []);
        setHasMore(Boolean(data.pagination?.hasMore));
        setTotal(Number(data.pagination?.total || 0));
        setPage(opts.pageNum);
        setLocationLabel(data.location?.label || null);
      } catch {
        setErrorMsg("Erro de conexão ao carregar lojas. Tente novamente.");
      } finally {
        setLoading(false);
        setLoadingMore(false);
      }
    },
    []
  );

  // Restaura último CEP e lojas favoritas do navegador no carregamento inicial
  useEffect(() => {
    let savedCep = "";
    try {
      savedCep = localStorage.getItem(STORAGE_KEY_CEP) || "";
      const savedFavs = JSON.parse(localStorage.getItem(STORAGE_KEY_FAVS) || "[]");
      if (Array.isArray(savedFavs)) setFavoriteIds(savedFavs);
    } catch {}

    if (cleanCep(savedCep).length === 8) {
      const formatted = formatCep(savedCep);
      setCepInput(formatted);
      setActiveCep(formatted);
      fetchStores({ pageNum: 1, cep: formatted });
    } else {
      fetchStores({ pageNum: 1 });
    }
  }, [fetchStores]);

  function toggleFavorite(e: React.MouseEvent, storeId: string) {
    e.preventDefault();
    e.stopPropagation();
    setFavoriteIds((prev) => {
      const next = prev.includes(storeId)
        ? prev.filter((id) => id !== storeId)
        : [storeId, ...prev];
      try {
        localStorage.setItem(STORAGE_KEY_FAVS, JSON.stringify(next));
      } catch {}
      return next;
    });
  }

  // Busca ao vivo de produtos nas lojas próximas
  useEffect(() => {
    if (searchMode !== "produtos") return;
    const q = productQuery.trim();
    if (q.length < 2) {
      setProductResults([]);
      return;
    }
    const timer = setTimeout(async () => {
      setLoadingProducts(true);
      try {
        const res = await fetch(`/api/stores/products?q=${encodeURIComponent(q)}`);
        const data = await res.json();
        if (res.ok && data?.ok) {
          setProductResults(data.products || []);
        } else {
          setProductResults([]);
        }
      } catch {
        setProductResults([]);
      } finally {
        setLoadingProducts(false);
      }
    }, 300);
    return () => clearTimeout(timer);
  }, [searchMode, productQuery]);

  // Refaz busca ao alterar filtros
  useEffect(() => {
    const timer = setTimeout(() => {
      fetchStores({
        pageNum: 1,
        cep: activeCep || undefined,
        coords: geoCoords,
        q: searchQuery,
        category: selectedCategory,
        openNow: openNowOnly,
        delivers: deliversOnly,
      });
    }, 250);
    return () => clearTimeout(timer);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [selectedCategory, openNowOnly, deliversOnly, searchQuery]);

  function handleSearchByCep(e?: React.FormEvent) {
    if (e) e.preventDefault();
    const digits = cleanCep(cepInput);

    if (!digits) {
      setActiveCep("");
      setGeoCoords(null);
      setLocationLabel(null);
      try {
        localStorage.removeItem(STORAGE_KEY_CEP);
      } catch {}
      fetchStores({
        pageNum: 1,
        q: searchQuery,
        category: selectedCategory,
        openNow: openNowOnly,
      });
      return;
    }

    if (digits.length !== 8) {
      setErrorMsg("CEP inválido. Digite os 8 números no formato 00000-000.");
      return;
    }

    const formatted = formatCep(digits);
    setCepInput(formatted);
    setActiveCep(formatted);
    setGeoCoords(null);
    try {
      localStorage.setItem(STORAGE_KEY_CEP, formatted);
    } catch {}

    fetchStores({
      pageNum: 1,
      cep: formatted,
      q: searchQuery,
      category: selectedCategory,
      openNow: openNowOnly,
      delivers: deliversOnly,
    });
  }

  function handleUseMyLocation() {
    if (typeof navigator === "undefined" || !navigator.geolocation) {
      setErrorMsg("Seu navegador não suporta geolocalização.");
      return;
    }
    setLocating(true);
    setErrorMsg(null);
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        const coords = {
          lat: pos.coords.latitude,
          lng: pos.coords.longitude,
        };
        setGeoCoords(coords);
        setActiveCep("");
        setCepInput("");
        setLocating(false);
        fetchStores({
          pageNum: 1,
          coords,
          q: searchQuery,
          category: selectedCategory,
          openNow: openNowOnly,
        });
      },
      () => {
        setLocating(false);
        setErrorMsg("Não foi possível obter sua localização. Informe seu CEP.");
      },
      { timeout: 8000 }
    );
  }

  function handleClearCep() {
    setCepInput("");
    setActiveCep("");
    setGeoCoords(null);
    setLocationLabel(null);
    setDeliversOnly(false);
    setErrorMsg(null);
    try {
      localStorage.removeItem(STORAGE_KEY_CEP);
    } catch {}
    fetchStores({
      pageNum: 1,
      q: searchQuery,
      category: selectedCategory,
      openNow: openNowOnly,
    });
  }

  return (
    <section
      id="lojas"
      className="scroll-mt-24 bg-white dark:bg-slate-900/90 rounded-[32px] sm:rounded-[36px] border border-slate-200/80 dark:border-white/10 shadow-sm shadow-slate-300/30 dark:shadow-none p-5 sm:p-8 space-y-5 transition-colors"
    >
      {/* Título e subtítulo */}
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-3">
        <div>
          <span className="inline-flex items-center gap-1.5 text-[10px] font-black uppercase tracking-widest text-emerald-700 dark:text-emerald-300 bg-emerald-50 dark:bg-emerald-950/60 border border-emerald-200/70 dark:border-emerald-800/60 px-3 py-1 rounded-full">
            <MapPin className="w-3.5 h-3.5" />
            Perto de você
          </span>
          <h2 className="leading-[0.95] text-slate-900 dark:text-white mt-2.5">
            <span className="font-display font-black uppercase text-3xl sm:text-5xl tracking-tight">
              LOJAS{" "}
            </span>
            <span className="font-editorial italic font-medium text-2xl sm:text-4xl text-slate-600 dark:text-slate-300">
              perto de você.
            </span>
          </h2>
          <p className="text-xs sm:text-sm text-slate-500 dark:text-slate-400 mt-1.5 font-medium">
            Digite seu CEP para ver lojas abertas, distância aproximada e taxa de entrega na sua região.
          </p>
        </div>

        {locationLabel && (
          <div className="inline-flex items-center gap-2 px-3 py-2 rounded-2xl bg-emerald-50 dark:bg-emerald-950/60 border border-emerald-200 dark:border-emerald-800/60 text-xs font-bold text-emerald-900 dark:text-emerald-200 self-start sm:self-auto">
            <MapPin className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400 shrink-0" />
            <span className="truncate max-w-[200px] sm:max-w-[260px]">{locationLabel}</span>
            <button
              type="button"
              onClick={handleClearCep}
              aria-label="Limpar localização"
              className="p-0.5 hover:bg-emerald-100 dark:hover:bg-emerald-900 rounded-full transition"
            >
              <X className="w-3.5 h-3.5 text-emerald-700 dark:text-emerald-300" />
            </button>
          </div>
        )}
      </div>

      {/* Formulário de CEP + Localização */}
      <form onSubmit={handleSearchByCep} className="flex flex-col sm:flex-row gap-2.5">
        <div className="relative flex-1">
          <MapPin className="w-4 h-4 text-slate-400 absolute left-4 top-1/2 -translate-y-1/2 pointer-events-none" />
          <input
            type="text"
            inputMode="numeric"
            value={cepInput}
            onChange={(e) => {
              setCepInput(formatCep(e.target.value));
              if (errorMsg) setErrorMsg(null);
            }}
            placeholder="Digite seu CEP (00000-000)"
            maxLength={9}
            aria-label="CEP para buscar lojas próximas"
            className="w-full h-12 pl-11 pr-4 rounded-full bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 focus:border-[#059669] focus:bg-white dark:focus:bg-slate-950 text-sm font-bold text-slate-900 dark:text-white placeholder:text-slate-400 outline-none transition"
          />
        </div>

        <button
          type="submit"
          disabled={loading}
          className="h-12 px-7 rounded-full bg-slate-900 dark:bg-[#DDF550] hover:bg-black dark:hover:brightness-95 text-white dark:text-[#141A07] font-black text-xs uppercase tracking-wider shadow-md flex items-center justify-center gap-2 active:scale-[0.98] transition shrink-0"
        >
          {loading ? (
            <Loader2 className="w-4 h-4 animate-spin" />
          ) : (
            <Search className="w-4 h-4" />
          )}
          <span>Buscar</span>
        </button>

        <button
          type="button"
          onClick={handleUseMyLocation}
          disabled={locating}
          className="h-12 px-5 rounded-full bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 text-slate-800 dark:text-slate-100 font-bold text-xs sm:text-sm flex items-center justify-center gap-2 active:scale-[0.98] transition shrink-0"
        >
          {locating ? (
            <Loader2 className="w-4 h-4 animate-spin text-[#059669]" />
          ) : (
            <LocateFixed className="w-4 h-4 text-[#059669] dark:text-[#DDF550]" />
          )}
          <span>Usar minha localização</span>
        </button>
      </form>

      {/* Busca por loja / produto + Filtros */}
      <div className="space-y-3">
        <div className="flex flex-col sm:flex-row gap-2.5">
          <div className="inline-flex bg-slate-100 dark:bg-slate-800 p-1 rounded-full shrink-0 self-start">
            <button
              type="button"
              onClick={() => setSearchMode("lojas")}
              className={`px-3.5 py-1.5 rounded-full text-xs font-extrabold transition ${
                searchMode === "lojas"
                  ? "bg-white dark:bg-slate-950 text-slate-900 dark:text-white shadow-xs"
                  : "text-slate-500 dark:text-slate-400 hover:text-slate-800 dark:hover:text-white"
              }`}
            >
              Lojas
            </button>
            <button
              type="button"
              onClick={() => setSearchMode("produtos")}
              className={`px-3.5 py-1.5 rounded-full text-xs font-extrabold transition inline-flex items-center gap-1 ${
                searchMode === "produtos"
                  ? "bg-white dark:bg-slate-950 text-slate-900 dark:text-white shadow-xs"
                  : "text-slate-500 dark:text-slate-400 hover:text-slate-800 dark:hover:text-white"
              }`}
            >
              <Package className="w-3.5 h-3.5" />
              Produtos
            </button>
          </div>

          {searchMode === "lojas" ? (
            <div className="relative flex-1 sm:max-w-xs">
              <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Buscar loja por nome..."
                aria-label="Buscar loja por nome"
                className="w-full h-10 pl-10 pr-3 rounded-full bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 focus:border-[#059669] focus:bg-white dark:focus:bg-slate-950 text-xs sm:text-sm font-medium text-slate-800 dark:text-white placeholder:text-slate-400 outline-none transition"
              />
            </div>
          ) : (
            <div className="relative flex-1 sm:max-w-md">
              <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                type="text"
                value={productQuery}
                onChange={(e) => setProductQuery(e.target.value)}
                placeholder="Buscar produto nas lojas (ex: pão, marmita, coca)..."
                aria-label="Buscar produto nas lojas próximas"
                className="w-full h-10 pl-10 pr-3 rounded-full bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 focus:border-[#059669] focus:bg-white dark:focus:bg-slate-950 text-xs sm:text-sm font-medium text-slate-800 dark:text-white placeholder:text-slate-400 outline-none transition"
              />
            </div>
          )}

          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => setOpenNowOnly((v) => !v)}
              className={`h-10 px-4 rounded-full text-xs font-extrabold border transition active:scale-[0.98] ${
                openNowOnly
                  ? "bg-[#059669] text-white border-[#059669] shadow-xs"
                  : "bg-white dark:bg-slate-950 text-slate-600 dark:text-slate-300 border-slate-200 dark:border-slate-800 hover:bg-slate-50 dark:hover:bg-slate-800"
              }`}
            >
              Aberta agora
            </button>

            <button
              type="button"
              disabled={!activeCep}
              onClick={() => setDeliversOnly((v) => !v)}
              title={!activeCep ? "Informe seu CEP para filtrar por entrega" : undefined}
              className={`h-10 px-4 rounded-full text-xs font-extrabold border transition active:scale-[0.98] disabled:opacity-45 disabled:cursor-not-allowed ${
                deliversOnly && activeCep
                  ? "bg-[#059669] text-white border-[#059669] shadow-xs"
                  : "bg-white dark:bg-slate-950 text-slate-600 dark:text-slate-300 border-slate-200 dark:border-slate-800 hover:bg-slate-50 dark:hover:bg-slate-800"
              }`}
            >
              Entrega no meu CEP
            </button>
          </div>
        </div>

        {categories.length > 0 && (
          <div className="flex items-center gap-2 overflow-x-auto scrollbar-none pb-1">
            {["Todas", ...categories].map((cat) => (
              <button
                key={cat}
                type="button"
                onClick={() => setSelectedCategory(cat)}
                className={`shrink-0 px-3.5 py-1.5 rounded-full text-xs font-bold border transition active:scale-[0.98] ${
                  selectedCategory === cat
                    ? "bg-slate-900 dark:bg-[#DDF550] text-white dark:text-[#141A07] border-slate-900 dark:border-[#DDF550]"
                    : "bg-slate-50 dark:bg-slate-950 text-slate-600 dark:text-slate-300 border-slate-200 dark:border-slate-800 hover:bg-slate-100 dark:hover:bg-slate-800"
                }`}
              >
                {cat}
              </button>
            ))}
          </div>
        )}
      </div>

      {/* Erro */}
      {errorMsg && (
        <div className="p-3.5 rounded-2xl bg-rose-50 dark:bg-rose-950/50 border border-rose-200 dark:border-rose-800 text-rose-800 dark:text-rose-200 text-xs sm:text-sm font-bold flex items-center gap-2.5">
          <AlertCircle className="w-4 h-4 text-rose-600 dark:text-rose-400 shrink-0" />
          <span>{errorMsg}</span>
        </div>
      )}

      {/* Lista / Loading / Empty State */}
      {searchMode === "produtos" ? (
        loadingProducts ? (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3.5">
            {[1, 2, 3].map((n) => (
              <div key={n} className="h-24 rounded-2xl bg-slate-100 dark:bg-slate-800 animate-pulse" />
            ))}
          </div>
        ) : productQuery.trim().length < 2 ? (
          <div className="py-8 text-center rounded-3xl bg-slate-50 dark:bg-slate-950 border border-dashed border-slate-200 dark:border-slate-800 text-xs text-slate-500 dark:text-slate-400 font-medium">
            Digite pelo menos 2 letras para buscar produtos nas lojas cadastradas.
          </div>
        ) : productResults.length === 0 ? (
          <div className="py-8 text-center rounded-3xl bg-slate-50 dark:bg-slate-950 border border-dashed border-slate-200 dark:border-slate-800 text-xs text-slate-500 dark:text-slate-400 font-medium">
            Nenhum produto encontrado para &ldquo;{productQuery}&rdquo;.
          </div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3.5">
            {productResults.map((item) => (
              <Link
                key={item.id}
                href={`/${item.store.slug}`}
                className="group bg-white dark:bg-slate-950 hover:bg-emerald-50/30 dark:hover:bg-slate-800/80 rounded-2xl p-3.5 border border-slate-200/80 dark:border-slate-800 hover:border-emerald-300 shadow-xs hover:shadow-md transition flex items-center gap-3"
              >
                <div className="w-14 h-14 rounded-xl bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-800 overflow-hidden shrink-0 flex items-center justify-center">
                  {item.image_url ? (
                    <img src={item.image_url} alt={item.name} className="w-full h-full object-cover" />
                  ) : (
                    <Package className="w-5 h-5 text-slate-400" />
                  )}
                </div>
                <div className="flex-1 min-w-0">
                  <p className="font-extrabold text-sm text-slate-900 dark:text-white group-hover:text-emerald-700 dark:group-hover:text-emerald-400 truncate">
                    {item.name}
                  </p>
                  <p className="text-[11px] font-semibold text-slate-500 dark:text-slate-400 truncate">
                    {item.store.name}
                  </p>
                  <div className="flex items-center gap-2 mt-1">
                    <span className="font-display text-lg font-black text-[#059669] dark:text-[#DDF550]">
                      {formatBRL(item.price)}
                    </span>
                    <span
                      className={`text-[10px] font-extrabold px-2 py-0.5 rounded-full ${
                        item.available
                          ? "bg-emerald-50 dark:bg-emerald-950/60 text-emerald-700 dark:text-emerald-300"
                          : "bg-rose-50 dark:bg-rose-950/60 text-rose-700 dark:text-rose-300"
                      }`}
                    >
                      {item.available ? "Disponível" : "Esgotado"}
                    </span>
                  </div>
                </div>
              </Link>
            ))}
          </div>
        )
      ) : loading ? (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3.5">
          {[1, 2, 3].map((n) => (
            <div
              key={n}
              className="h-28 rounded-2xl bg-slate-100 dark:bg-slate-800 animate-pulse border border-slate-200/50 dark:border-slate-700"
            />
          ))}
        </div>
      ) : stores.length === 0 ? (
        <div className="py-8 px-4 text-center rounded-3xl bg-slate-50 dark:bg-slate-950 border border-dashed border-slate-200 dark:border-slate-800 space-y-2">
          <div className="w-12 h-12 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 flex items-center justify-center mx-auto text-slate-400">
            <StoreIcon className="w-6 h-6" />
          </div>
          <h3 className="font-extrabold text-sm sm:text-base text-slate-800 dark:text-white">
            Nenhuma loja perto de você encontrada
          </h3>
          <p className="text-xs text-slate-500 dark:text-slate-400 max-w-sm mx-auto">
            Tente outro CEP, remova os filtros ativos ou procure pelo nome de uma loja.
          </p>
        </div>
      ) : (
        <>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
            {[...stores]
              .sort((a, b) => {
                const af = favoriteIds.includes(a.id) ? 0 : 1;
                const bf = favoriteIds.includes(b.id) ? 0 : 1;
                return af - bf;
              })
              .map((store) => {
                const locationText = [store.neighborhood, store.city]
                  .filter(Boolean)
                  .join(" • ");
                const isFav = favoriteIds.includes(store.id);

                return (
                  <Link
                    key={store.id}
                    href={`/${store.slug}`}
                    className="group bg-white dark:bg-slate-950 hover:bg-emerald-50/30 dark:hover:bg-slate-800/70 rounded-[24px] p-4 border border-slate-200/80 dark:border-slate-800 hover:border-emerald-300 dark:hover:border-emerald-500/50 shadow-xs hover:shadow-xl hover:shadow-slate-300/30 dark:hover:shadow-black/30 hover:-translate-y-0.5 transition-all flex items-start gap-3.5 active:scale-[0.99]"
                  >
                    {/* Logo */}
                    <div
                      style={{ borderColor: `${store.primary_color}55` }}
                      className="w-14 h-14 rounded-2xl bg-slate-50 dark:bg-slate-900 border-2 flex items-center justify-center overflow-hidden shrink-0 shadow-xs"
                    >
                      {store.logo_url ? (
                        <img
                          src={store.logo_url}
                          alt={store.name}
                          className="w-full h-full object-cover group-hover:scale-105 transition-transform"
                        />
                      ) : (
                        <span
                          style={{ color: store.primary_color }}
                          className="font-display font-black text-xl tracking-tight"
                        >
                          {store.name.slice(0, 2).toUpperCase()}
                        </span>
                      )}
                    </div>

                    {/* Infos */}
                    <div className="flex-1 min-w-0 space-y-1">
                      <div className="flex items-start justify-between gap-2">
                        <h3 className="font-display font-black uppercase text-lg leading-tight text-slate-900 dark:text-white group-hover:text-emerald-700 dark:group-hover:text-[#DDF550] truncate transition-colors">
                          {store.name}
                        </h3>
                        <button
                          type="button"
                          onClick={(e) => toggleFavorite(e, store.id)}
                          aria-label={isFav ? "Remover dos favoritos" : "Favoritar loja"}
                          className="p-1 rounded-full hover:bg-rose-50 dark:hover:bg-rose-950/60 transition shrink-0"
                        >
                          <Heart
                            className={`w-4 h-4 ${
                              isFav ? "fill-rose-500 text-rose-500" : "text-slate-300 dark:text-slate-600 hover:text-rose-400"
                            }`}
                          />
                        </button>
                      </div>

                      <p className="text-[11px] font-semibold text-slate-500 dark:text-slate-400 truncate">
                        {store.category}
                        {locationText ? ` • ${locationText}` : ""}
                      </p>

                      {(store.delivery_estimate || store.min_order !== null) && (
                        <p className="text-[10px] font-semibold text-slate-500 dark:text-slate-400">
                          {store.delivery_estimate ? `⏱ ${store.delivery_estimate}` : ""}
                          {store.delivery_estimate && store.min_order !== null ? " • " : ""}
                          {store.min_order !== null ? `Mín. ${formatBRL(store.min_order)}` : ""}
                        </p>
                      )}

                      <div className="flex flex-wrap items-center gap-1.5 pt-1">
                        <span
                          className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-extrabold border ${
                            store.is_open
                              ? "bg-emerald-50 dark:bg-emerald-950/60 text-emerald-700 dark:text-emerald-300 border-emerald-200 dark:border-emerald-800/60"
                              : "bg-slate-100 dark:bg-slate-800 text-slate-500 dark:text-slate-400 border-slate-200 dark:border-slate-700"
                          }`}
                        >
                          <span
                            className={`w-1.5 h-1.5 rounded-full ${
                              store.is_open ? "bg-emerald-500 animate-pulse" : "bg-slate-400"
                            }`}
                          />
                          {store.is_open ? "Aberta" : "Fechada"}
                        </span>

                        {store.distance_label && (
                          <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-bold bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300">
                            <MapPin className="w-2.5 h-2.5" />
                            {store.distance_label}
                          </span>
                        )}

                        {activeCep && (
                          store.delivers ? (
                            <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-extrabold bg-amber-50 dark:bg-amber-950/60 text-amber-800 dark:text-amber-300 border border-amber-200 dark:border-amber-800/60">
                              <Bike className="w-2.5 h-2.5" />
                              {Number(store.delivery_fee || 0) === 0
                                ? "Entrega grátis"
                                : `Frete ${formatBRL(Number(store.delivery_fee || 0))}`}
                            </span>
                          ) : (
                            <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-bold bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300">
                              <Clock className="w-2.5 h-2.5" />
                              Só retirada
                            </span>
                          )
                        )}
                      </div>

                      {Array.isArray(store.payment_methods) && store.payment_methods.length > 0 && (
                        <p className="text-[10px] text-slate-400 font-semibold truncate pt-0.5">
                          Aceita: {store.payment_methods.join(" • ")}
                        </p>
                      )}
                    </div>
                  </Link>
                );
              })}
          </div>

          <div className="flex flex-col sm:flex-row items-center justify-between gap-2 pt-2">
            <p className="text-xs font-medium text-slate-400">
              Mostrando {stores.length} de {total} loja{total === 1 ? "" : "s"}
            </p>
            {hasMore && (
              <button
                type="button"
                disabled={loadingMore}
                onClick={() =>
                  fetchStores({
                    pageNum: page + 1,
                    append: true,
                    cep: activeCep || undefined,
                    coords: geoCoords,
                    q: searchQuery,
                    category: selectedCategory,
                    openNow: openNowOnly,
                    delivers: deliversOnly,
                  })
                }
                className="px-6 py-2.5 rounded-full bg-slate-900 dark:bg-[#DDF550] hover:bg-black dark:hover:brightness-95 text-white dark:text-[#141A07] font-black text-xs uppercase tracking-wider inline-flex items-center gap-2 active:scale-[0.98] transition"
              >
                {loadingMore && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
                <span>Ver mais</span>
              </button>
            )}
          </div>
        </>
      )}
    </section>
  );
}
