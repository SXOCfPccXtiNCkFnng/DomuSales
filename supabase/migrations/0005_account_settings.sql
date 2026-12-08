-- Configurações da conta: WhatsApp de contato e preferências de avisos.
-- Rodar depois de 0004_store_page.sql.

-- WhatsApp da pessoa (para os avisos da Domu Sales), só números com DDI 55.
ALTER TABLE public.accounts ADD COLUMN IF NOT EXISTS phone VARCHAR(15);
DO $$
BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'accounts_phone_format') THEN
    ALTER TABLE public.accounts ADD CONSTRAINT accounts_phone_format CHECK (phone IS NULL OR phone ~ '^55[0-9]{10,11}$');
  END IF;
END $$;

-- Avisos que a pessoa quer receber: { "weeklySummary": true, "saleAlert": true, ... }
ALTER TABLE public.accounts ADD COLUMN IF NOT EXISTS preferences JSONB NOT NULL DEFAULT '{}'::jsonb;
