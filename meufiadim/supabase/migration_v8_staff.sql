-- ==============================================================================
-- MIGRATION v8 — Parte 2: Acesso de Funcionários & Auditoria de Ações
-- Executar no SQL Editor do Supabase (idempotente, sem apagar dados existentes)
-- ==============================================================================

-- 1. Tabela de funcionários vinculados a uma única loja
CREATE TABLE IF NOT EXISTS public.store_staff (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  store_id UUID NOT NULL REFERENCES public.stores(id) ON DELETE CASCADE,
  user_id UUID NOT NULL UNIQUE,
  name TEXT NOT NULL,
  email TEXT NOT NULL,
  role TEXT NOT NULL DEFAULT 'staff' CHECK (role IN ('staff')),
  active BOOLEAN NOT NULL DEFAULT true,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_store_staff_store ON public.store_staff(store_id);
CREATE INDEX IF NOT EXISTS idx_store_staff_user ON public.store_staff(user_id);
ALTER TABLE public.store_staff ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Dono gerencia equipe da loja" ON public.store_staff;
CREATE POLICY "Dono gerencia equipe da loja"
  ON public.store_staff FOR ALL USING (
    EXISTS (
      SELECT 1 FROM public.stores
      WHERE stores.id = store_staff.store_id
        AND stores.owner_id = auth.uid()
    )
  );

-- 2. Log de auditoria: quem fez cada venda, lançamento e mudança de status
CREATE TABLE IF NOT EXISTS public.store_audit_log (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  store_id UUID NOT NULL REFERENCES public.stores(id) ON DELETE CASCADE,
  actor_user_id UUID,
  actor_name TEXT,
  actor_role TEXT CHECK (actor_role IN ('owner', 'staff')),
  action TEXT NOT NULL,
  entity_type TEXT,
  entity_id TEXT,
  details JSONB,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_store_audit_store ON public.store_audit_log(store_id, created_at DESC);
ALTER TABLE public.store_audit_log ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Dono visualiza auditoria da loja" ON public.store_audit_log;
CREATE POLICY "Dono visualiza auditoria da loja"
  ON public.store_audit_log FOR SELECT USING (
    EXISTS (
      SELECT 1 FROM public.stores
      WHERE stores.id = store_audit_log.store_id
        AND stores.owner_id = auth.uid()
    )
  );
