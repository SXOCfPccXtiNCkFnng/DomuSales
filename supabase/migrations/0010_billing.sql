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
