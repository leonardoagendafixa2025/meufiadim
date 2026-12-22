-- ==============================================================================
-- MIGRATION v9 — InfiniteTag própria por loja (sem misturar com comissão)
-- Executar no SQL Editor do Supabase (idempotente, sem apagar dados existentes)
-- ==============================================================================

-- 1. Campos de InfiniteTag da loja em public.stores
ALTER TABLE public.stores
  ADD COLUMN IF NOT EXISTS infinitepay_handle TEXT,
  ADD COLUMN IF NOT EXISTS infinitepay_enabled BOOLEAN NOT NULL DEFAULT false;

-- 2. Links de pagamento gerados com a InfiniteTag da própria loja
CREATE TABLE IF NOT EXISTS public.store_payment_links (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  store_id UUID NOT NULL REFERENCES public.stores(id) ON DELETE CASCADE,
  kind TEXT NOT NULL CHECK (kind IN ('order', 'fiado', 'test')),
  order_id UUID REFERENCES public.sales(id) ON DELETE SET NULL,
  fiado_payment_id UUID REFERENCES public.fiado_payments(id) ON DELETE SET NULL,
  customer_id UUID REFERENCES public.customers(id) ON DELETE SET NULL,
  handle_used TEXT NOT NULL,
  order_nsu TEXT UNIQUE NOT NULL,
  invoice_slug TEXT,
  checkout_url TEXT,
  amount_cents INTEGER NOT NULL CHECK (amount_cents > 0),
  status TEXT NOT NULL CHECK (status IN ('pending', 'paid', 'amount_mismatch', 'cancelled')) DEFAULT 'pending',
  paid_amount_cents INTEGER,
  transaction_nsu TEXT,
  receipt_url TEXT,
  raw_webhook JSONB,
  paid_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_store_pay_links_store ON public.store_payment_links(store_id, created_at DESC);
CREATE INDEX IF NOT EXISTS idx_store_pay_links_nsu ON public.store_payment_links(order_nsu);

ALTER TABLE public.store_payment_links ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Dono visualiza links de pagamento da loja" ON public.store_payment_links;
CREATE POLICY "Dono visualiza links de pagamento da loja"
  ON public.store_payment_links FOR SELECT USING (
    EXISTS (
      SELECT 1 FROM public.stores
      WHERE stores.id = store_payment_links.store_id
        AND stores.owner_id = auth.uid()
    )
  );
