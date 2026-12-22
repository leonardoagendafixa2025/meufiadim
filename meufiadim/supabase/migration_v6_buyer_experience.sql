-- ==============================================================================
-- MIGRATION v6 — Fase 1: Pagamentos de Fiado (Aguardando Confirmação)
-- Executar no SQL Editor do Supabase (idempotente, sem apagar dados existentes)
-- ==============================================================================

CREATE TABLE IF NOT EXISTS public.fiado_payments (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  store_id UUID NOT NULL REFERENCES public.stores(id) ON DELETE CASCADE,
  customer_id UUID NOT NULL REFERENCES public.customers(id) ON DELETE CASCADE,
  amount NUMERIC(10,2) NOT NULL CHECK (amount > 0),
  method TEXT NOT NULL DEFAULT 'Pix',
  pix_code TEXT,
  status TEXT NOT NULL CHECK (status IN ('pending', 'confirmed', 'rejected')) DEFAULT 'pending',
  note TEXT,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  confirmed_at TIMESTAMPTZ
);

CREATE INDEX IF NOT EXISTS idx_fiado_payments_store_customer
  ON public.fiado_payments(store_id, customer_id, created_at DESC);

ALTER TABLE public.fiado_payments ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Dono gerencia pagamentos de fiado da loja" ON public.fiado_payments;
CREATE POLICY "Dono gerencia pagamentos de fiado da loja"
  ON public.fiado_payments FOR ALL USING (
    EXISTS (
      SELECT 1 FROM public.stores
      WHERE stores.id = fiado_payments.store_id
        AND stores.owner_id = auth.uid()
    )
  );
