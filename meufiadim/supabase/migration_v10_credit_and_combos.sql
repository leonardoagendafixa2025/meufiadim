-- ==============================================================================
-- MIGRATION v10: Política de Crédito/Trava do Fiado + Kits/Combos Automáticos
-- ==============================================================================

-- 1. Política de crédito na loja e rastreio de descontos de combo em vendas
ALTER TABLE public.stores
  ADD COLUMN IF NOT EXISTS fiado_credit_policy JSONB DEFAULT '{"enforceCreditLimit": true, "blockZeroLimit": false, "blockOverdueFiado": false}'::jsonb;

ALTER TABLE public.sales
  ADD COLUMN IF NOT EXISTS combo_discount NUMERIC(10,2) DEFAULT 0.00;

ALTER TABLE public.sales
  ADD COLUMN IF NOT EXISTS applied_combos JSONB;

-- 2. Tabela de Kits / Combos com Desconto Automático
CREATE TABLE IF NOT EXISTS public.store_combos (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  store_id UUID NOT NULL REFERENCES public.stores(id) ON DELETE CASCADE,
  name TEXT NOT NULL,
  description TEXT,
  items JSONB NOT NULL DEFAULT '[]'::jsonb,
  discount_type TEXT CHECK (discount_type IN ('percent', 'fixed', 'combo_price')) NOT NULL DEFAULT 'percent',
  discount_value NUMERIC(10,2) NOT NULL DEFAULT 0.00,
  image_url TEXT,
  active BOOLEAN NOT NULL DEFAULT true,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_store_combos_store ON public.store_combos(store_id);

ALTER TABLE public.store_combos ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Combos visiveis publicamente" ON public.store_combos;
CREATE POLICY "Combos visiveis publicamente"
  ON public.store_combos
  FOR SELECT
  USING (true);

DROP POLICY IF EXISTS "Dono gerencia seus combos" ON public.store_combos;
CREATE POLICY "Dono gerencia seus combos"
  ON public.store_combos
  FOR ALL
  USING (
    EXISTS (
      SELECT 1 FROM public.stores
      WHERE stores.id = store_combos.store_id
        AND stores.owner_id = auth.uid()
    )
  );
