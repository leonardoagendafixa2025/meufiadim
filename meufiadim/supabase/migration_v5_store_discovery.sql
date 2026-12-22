-- ==============================================================================
-- MIGRATION v5 — Descoberta de Lojas Próximas (Home estilo iFood) & Geocache
-- Executar no SQL Editor do Supabase (idempotente e seguro para reexecução)
-- ==============================================================================

-- 1. Colunas de endereço, categoria, visibilidade pública e geolocalização na tabela stores
ALTER TABLE public.stores
  ADD COLUMN IF NOT EXISTS category TEXT DEFAULT 'Geral',
  ADD COLUMN IF NOT EXISTS cep TEXT,
  ADD COLUMN IF NOT EXISTS street TEXT,
  ADD COLUMN IF NOT EXISTS address_number TEXT,
  ADD COLUMN IF NOT EXISTS neighborhood TEXT,
  ADD COLUMN IF NOT EXISTS city TEXT,
  ADD COLUMN IF NOT EXISTS state TEXT,
  ADD COLUMN IF NOT EXISTS latitude DOUBLE PRECISION,
  ADD COLUMN IF NOT EXISTS longitude DOUBLE PRECISION,
  ADD COLUMN IF NOT EXISTS hide_street_address BOOLEAN NOT NULL DEFAULT false,
  ADD COLUMN IF NOT EXISTS show_in_directory BOOLEAN NOT NULL DEFAULT false;

CREATE INDEX IF NOT EXISTS idx_stores_directory
  ON public.stores(status, show_in_directory);

CREATE INDEX IF NOT EXISTS idx_stores_city_neighborhood
  ON public.stores(city, neighborhood);

-- 2. Cache persistente de geocodificação (evita chamadas repetidas ao Nominatim)
CREATE TABLE IF NOT EXISTS public.geocode_cache (
  cache_key TEXT PRIMARY KEY,
  latitude DOUBLE PRECISION NOT NULL,
  longitude DOUBLE PRECISION NOT NULL,
  source TEXT NOT NULL DEFAULT 'nominatim',
  created_at TIMESTAMPTZ DEFAULT NOW()
);

ALTER TABLE public.geocode_cache ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Leitura publica do cache geo" ON public.geocode_cache;
CREATE POLICY "Leitura publica do cache geo"
  ON public.geocode_cache FOR SELECT USING (true);
