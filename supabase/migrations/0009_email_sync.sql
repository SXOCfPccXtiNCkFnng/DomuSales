-- Recuperação de senha e vendas vindas dos programas (Shopee).
-- Rodar depois de 0008_plan_chosen.sql.

-- Pedidos de nova senha: o e-mail leva um token aleatório; aqui fica só o hash (sha-256).
-- Vale 1 hora e só uma vez.
CREATE TABLE IF NOT EXISTS public.password_resets (
    token_hash CHAR(64) PRIMARY KEY,
    account_id UUID NOT NULL REFERENCES public.accounts(id) ON DELETE CASCADE,
    expires_at TIMESTAMPTZ NOT NULL,
    used_at TIMESTAMPTZ,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
CREATE INDEX IF NOT EXISTS idx_password_resets_account ON public.password_resets (account_id, created_at DESC);

ALTER TABLE public.password_resets ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS password_resets_deny_all ON public.password_resets;
CREATE POLICY password_resets_deny_all ON public.password_resets FOR ALL TO anon, authenticated USING (false) WITH CHECK (false);

-- Situação da venda que veio do programa: PENDING (aguardando a loja confirmar) ou COMPLETED.
-- Venda lançada à mão fica com NULL.
ALTER TABLE public.sales ADD COLUMN IF NOT EXISTS status VARCHAR(20);

-- Produto puxado da Shopee: "shopId:itemId" em products.external_id, para ligar a venda ao produto
-- e atualizar o preço sozinho.
CREATE INDEX IF NOT EXISTS idx_products_external ON public.products (account_id, channel, external_id);

-- Marca de quando a conta recebeu o e-mail de boas-vindas (não manda duas vezes).
ALTER TABLE public.accounts ADD COLUMN IF NOT EXISTS welcome_sent_at TIMESTAMPTZ;
