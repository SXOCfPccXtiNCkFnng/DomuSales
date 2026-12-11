-- Planos novos (dez/2026): Inicial, Essencial e Pro; assinatura mensal ou anual; garantia de 7 dias.
-- Sem esta migração, o plano Inicial não grava (a coluna accounts.plan só aceitava ESSENCIAL e PRO)
-- e o anual não é guardado.

-- 1) O plano Inicial passa a valer.
ALTER TABLE public.accounts DROP CONSTRAINT IF EXISTS accounts_plan_check;
ALTER TABLE public.accounts ADD CONSTRAINT accounts_plan_check CHECK (plan IN ('INICIAL', 'ESSENCIAL', 'PRO'));

-- 2) Mensal ou anual (no anual o pagamento libera 12 meses).
ALTER TABLE public.subscriptions
    ADD COLUMN IF NOT EXISTS cycle VARCHAR(10) NOT NULL DEFAULT 'MONTHLY',
    -- Garantia de 7 dias: quando o valor foi devolvido (uma vez por conta).
    ADD COLUMN IF NOT EXISTS refunded_at TIMESTAMPTZ;

ALTER TABLE public.subscriptions DROP CONSTRAINT IF EXISTS subscriptions_cycle_check;
ALTER TABLE public.subscriptions ADD CONSTRAINT subscriptions_cycle_check CHECK (cycle IN ('MONTHLY', 'YEARLY'));
