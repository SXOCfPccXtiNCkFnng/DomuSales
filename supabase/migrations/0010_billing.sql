-- Cobrança da assinatura pelo Asaas (Pix ou cartão, mensal).
-- Uma assinatura por conta. O painel só abre com a assinatura em dia (ver lib/billing/access.ts).

CREATE TABLE IF NOT EXISTS public.subscriptions (
    account_id UUID PRIMARY KEY REFERENCES public.accounts(id) ON DELETE CASCADE,
    plan VARCHAR(20) NOT NULL,
    -- PENDING (esperando o 1º pagamento) | ACTIVE | OVERDUE (atrasada) | CANCELED
    status VARCHAR(20) NOT NULL DEFAULT 'PENDING',
    billing_type VARCHAR(20) NOT NULL,           -- PIX | CREDIT_CARD
    value NUMERIC(10,2) NOT NULL,
    asaas_customer_id VARCHAR(40),
    asaas_subscription_id VARCHAR(40) UNIQUE,
    current_payment_id VARCHAR(40),              -- cobrança em aberto (para pagar de novo)
    invoice_url TEXT,
    paid_until DATE,                             -- acesso garantido até esta data
    canceled_at TIMESTAMPTZ,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- Avisos do Asaas já processados (o Asaas pode mandar o mesmo aviso mais de uma vez).
CREATE TABLE IF NOT EXISTS public.billing_events (
    event_id VARCHAR(120) PRIMARY KEY,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- CPF/CNPJ (o Asaas exige para cobrar) e contas liberadas sem cobrança (parceiros, testes).
ALTER TABLE public.accounts
    ADD COLUMN IF NOT EXISTS cpf_cnpj VARCHAR(14),
    ADD COLUMN IF NOT EXISTS billing_exempt BOOLEAN NOT NULL DEFAULT FALSE;

ALTER TABLE public.subscriptions ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.billing_events ENABLE ROW LEVEL SECURITY;
-- Sem políticas: só o servidor (service role) lê e grava.

-- Cupons de desconto na assinatura (criados no /interno → Cupons).
-- PERCENT: amount em % (1 a 100). FIXED: amount em reais por mês.
-- months: quantas cobranças levam o desconto (NULL = enquanto a assinatura durar).
-- Usos = assinaturas que já pagaram com o cupom (contado na hora, sem contador).
CREATE TABLE IF NOT EXISTS public.coupons (
    code VARCHAR(30) PRIMARY KEY,
    kind VARCHAR(10) NOT NULL CHECK (kind IN ('PERCENT', 'FIXED')),
    amount NUMERIC(10,2) NOT NULL CHECK (amount > 0),
    months SMALLINT CHECK (months IS NULL OR months > 0),
    plan VARCHAR(20),                            -- NULL = qualquer plano
    max_uses INTEGER CHECK (max_uses IS NULL OR max_uses > 0),
    expires_on DATE,                             -- último dia para usar
    active BOOLEAN NOT NULL DEFAULT TRUE,
    note TEXT,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

ALTER TABLE public.subscriptions
    ADD COLUMN IF NOT EXISTS coupon_code VARCHAR(30),
    ADD COLUMN IF NOT EXISTS coupon_months_left SMALLINT,      -- NULL com cupom = para sempre
    ADD COLUMN IF NOT EXISTS coupon_last_payment_id VARCHAR(40);

CREATE INDEX IF NOT EXISTS subscriptions_coupon_idx ON public.subscriptions (coupon_code) WHERE coupon_code IS NOT NULL;

ALTER TABLE public.coupons ENABLE ROW LEVEL SECURITY;
