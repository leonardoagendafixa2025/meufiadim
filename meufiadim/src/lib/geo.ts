import { cleanCep, fetchViaCep } from "@/lib/viacep";
import { getSupabaseAdmin } from "@/lib/encomendas";

export interface GeoCoords {
  latitude: number;
  longitude: number;
}

export const STORE_CATEGORIES = [
  "Mercadinho",
  "Marmitaria & Lanches",
  "Adega & Bebidas",
  "Padaria & Doces",
  "Roupas & Moda",
  "Encomendas",
  "Pet Shop",
  "Beleza & Saúde",
  "Geral",
] as const;

export type StoreCategory = (typeof STORE_CATEGORIES)[number];

/**
 * Calcula a distância em km entre duas coordenadas (fórmula de Haversine).
 */
export function haversineDistanceKm(
  lat1: number,
  lon1: number,
  lat2: number,
  lon2: number
): number {
  const R = 6371; // Raio da Terra em km
  const toRad = (deg: number) => (deg * Math.PI) / 180;
  const dLat = toRad(lat2 - lat1);
  const dLon = toRad(lon2 - lon1);
  const a =
    Math.sin(dLat / 2) * Math.sin(dLat / 2) +
    Math.cos(toRad(lat1)) *
      Math.cos(toRad(lat2)) *
      Math.sin(dLon / 2) *
      Math.sin(dLon / 2);
  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
  return Number((R * c).toFixed(2));
}

export function formatDistanceKm(km: number | null | undefined): string | null {
  if (km === null || km === undefined || !Number.isFinite(km)) return null;
  if (km < 1) {
    const meters = Math.max(50, Math.round((km * 1000) / 50) * 50);
    return `${meters} m`;
  }
  return `${km.toFixed(1).replace(".", ",")} km`;
}

// Cache em memória (24h) + controle de taxa para respeitar limite de 1 req/s do Nominatim
const memoryGeoCache = new Map<string, { coords: GeoCoords | null; expiresAt: number }>();
const CACHE_TTL_MS = 24 * 60 * 60 * 1000;
let lastNominatimCallMs = 0;

async function waitNominatimRateLimit() {
  const now = Date.now();
  const elapsed = now - lastNominatimCallMs;
  if (elapsed < 1050) {
    await new Promise((r) => setTimeout(r, 1050 - elapsed));
  }
  lastNominatimCallMs = Date.now();
}

async function queryNominatim(query: string): Promise<GeoCoords | null> {
  try {
    await waitNominatimRateLimit();
    const url = `https://nominatim.openstreetmap.org/search?format=json&limit=1&countrycodes=br&q=${encodeURIComponent(
      query
    )}`;
    const res = await fetch(url, {
      headers: {
        "User-Agent": "meufiadim-store-locator/1.0 (https://meufiadim.vercel.app)",
        "Accept-Language": "pt-BR,pt;q=0.9",
      },
      signal: AbortSignal.timeout(5000),
    });
    if (!res.ok) return null;
    const data = await res.json();
    if (!Array.isArray(data) || data.length === 0) return null;
    const lat = Number(data[0].lat);
    const lon = Number(data[0].lon);
    if (!Number.isFinite(lat) || !Number.isFinite(lon)) return null;
    return { latitude: lat, longitude: lon };
  } catch {
    return null;
  }
}

async function readDbGeoCache(cacheKey: string): Promise<GeoCoords | null> {
  try {
    const supabase = getSupabaseAdmin();
    const { data, error } = await supabase
      .from("geocode_cache")
      .select("latitude, longitude")
      .eq("cache_key", cacheKey)
      .maybeSingle();
    if (error || !data) return null;
    const lat = Number(data.latitude);
    const lon = Number(data.longitude);
    if (!Number.isFinite(lat) || !Number.isFinite(lon)) return null;
    return { latitude: lat, longitude: lon };
  } catch {
    return null;
  }
}

async function writeDbGeoCache(cacheKey: string, coords: GeoCoords) {
  try {
    const supabase = getSupabaseAdmin();
    await supabase.from("geocode_cache").upsert({
      cache_key: cacheKey,
      latitude: coords.latitude,
      longitude: coords.longitude,
      source: "nominatim",
    });
  } catch {
    // Tabela opcional: ignora silenciosamente se migration v5 ainda não rodou
  }
}

/**
 * Geocodifica um endereço brasileiro usando Nominatim (gratuito) com cache em memória + banco.
 */
export async function geocodeAddressServer(params: {
  cep?: string | null;
  street?: string | null;
  neighborhood?: string | null;
  city?: string | null;
  state?: string | null;
}): Promise<GeoCoords | null> {
  const digits = cleanCep(params.cep || "");
  const street = String(params.street || "").trim();
  const neighborhood = String(params.neighborhood || "").trim();
  const city = String(params.city || "").trim();
  const state = String(params.state || "").trim().toUpperCase();

  const cacheKey = digits.length === 8
    ? `cep:${digits}`
    : `addr:${[neighborhood, city, state].filter(Boolean).join("|").toLowerCase()}`;

  if (!cacheKey || cacheKey === "addr:") return null;

  const memHit = memoryGeoCache.get(cacheKey);
  if (memHit && memHit.expiresAt > Date.now()) {
    return memHit.coords;
  }

  const dbHit = await readDbGeoCache(cacheKey);
  if (dbHit) {
    memoryGeoCache.set(cacheKey, { coords: dbHit, expiresAt: Date.now() + CACHE_TTL_MS });
    return dbHit;
  }

  const queries: string[] = [];
  if (street && city) {
    queries.push([street, neighborhood, city, state, "Brasil"].filter(Boolean).join(", "));
  }
  if (neighborhood && city) {
    queries.push([neighborhood, city, state, "Brasil"].filter(Boolean).join(", "));
  }
  if (city) {
    queries.push([city, state, "Brasil"].filter(Boolean).join(", "));
  }
  if (digits.length === 8 && queries.length === 0) {
    queries.push(`${digits}, Brasil`);
  }

  let found: GeoCoords | null = null;
  for (const q of queries) {
    found = await queryNominatim(q);
    if (found) break;
  }

  memoryGeoCache.set(cacheKey, { coords: found, expiresAt: Date.now() + CACHE_TTL_MS });
  if (found) {
    await writeDbGeoCache(cacheKey, found);
  }
  return found;
}

/**
 * Valida CEP via ViaCEP e retorna endereço + coordenadas aproximadas.
 */
export async function resolveCepWithCoords(cep: string): Promise<{
  cep: string;
  street: string;
  neighborhood: string;
  city: string;
  state: string;
  coords: GeoCoords | null;
} | null> {
  const digits = cleanCep(cep);
  if (digits.length !== 8) return null;

  const viaCep = await fetchViaCep(digits);
  if (!viaCep) return null;

  const coords = await geocodeAddressServer({
    cep: digits,
    street: viaCep.logradouro,
    neighborhood: viaCep.bairro,
    city: viaCep.localidade,
    state: viaCep.uf,
  });

  return {
    cep: digits,
    street: viaCep.logradouro || "",
    neighborhood: viaCep.bairro || "",
    city: viaCep.localidade || "",
    state: viaCep.uf || "",
    coords,
  };
}
