-- ==============================================================================
-- MIGRATION v7 — Fase 3: Avaliações de Pedidos Entregues (sem DELETE para lojista)
-- Executar no SQL Editor do Supabase (idempotente, sem apagar dados existentes)
-- ==============================================================================

CREATE TABLE IF NOT EXISTS public.store_reviews (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  store_id UUID NOT NULL REFERENCES public.stores(id) ON DELETE CASCADE,
  order_id UUID UNIQUE NOT NULL REFERENCES public.sales(id) ON DELETE CASCADE,
  customer_id UUID NOT NULL REFERENCES public.customers(id) ON DELETE CASCADE,
  rating INTEGER NOT NULL CHECK (rating >= 1 AND rating <= 5),
  comment TEXT,
  merchant_reply TEXT,
  merchant_replied_at TIMESTAMPTZ,
  reported BOOLEAN NOT NULL DEFAULT false,
  report_reason TEXT,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_store_reviews_store
  ON public.store_reviews(store_id, created_at DESC);

ALTER TABLE public.store_reviews ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Leitura publica de avaliacoes" ON public.store_reviews;
CREATE POLICY "Leitura publica de avaliacoes"
  ON public.store_reviews FOR SELECT USING (true);

-- Lojista pode apenas atualizar resposta/denúncia, nunca apagar avaliações
DROP POLICY IF EXISTS "Dono responde ou denuncia avaliacao" ON public.store_reviews;
CREATE POLICY "Dono responde ou denuncia avaliacao"
  ON public.store_reviews FOR UPDATE USING (
    EXISTS (
      SELECT 1 FROM public.stores
      WHERE stores.id = store_reviews.store_id
        AND stores.owner_id = auth.uid()
    )
  );
