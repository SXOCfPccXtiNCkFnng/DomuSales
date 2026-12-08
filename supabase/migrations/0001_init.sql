-- Domu Sales: lojas de vitrine para afiliados e vendedores.
-- Rodar num projeto Supabase novo (separado do PainelDomu).

CREATE TABLE IF NOT EXISTS public.accounts (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    name VARCHAR(120) NOT NULL,
    email VARCHAR(255) NOT NULL UNIQUE,
    password_hash TEXT NOT NULL,
    plan VARCHAR(20) NOT NULL DEFAULT 'ESSENCIAL' CHECK (plan IN ('ESSENCIAL', 'PRO')),
    created_at TIMESTAMPTZ DEFAULT NOW()
);

-- Programas de afiliados que cada conta usa (página Programas do painel).
-- credentials: chaves de API do programa, cifradas pelo servidor antes de gravar.
CREATE TABLE IF NOT EXISTS public.affiliate_accounts (
    account_id UUID NOT NULL REFERENCES public.accounts(id) ON DELETE CASCADE,
    channel VARCHAR(30) NOT NULL,
    affiliate_tag VARCHAR(120),
    credentials TEXT,
    sync_status VARCHAR(20) NOT NULL DEFAULT 'LINK' CHECK (sync_status IN ('LINK', 'CONNECTED', 'ERROR')),
    last_sync_at TIMESTAMPTZ,
    created_at TIMESTAMPTZ DEFAULT NOW(),
    PRIMARY KEY (account_id, channel)
);

-- Loja pública: sales.domutech.digital/<slug>
CREATE TABLE IF NOT EXISTS public.stores (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    account_id UUID NOT NULL REFERENCES public.accounts(id) ON DELETE CASCADE,
    slug VARCHAR(60) NOT NULL UNIQUE CHECK (slug ~ '^[a-z0-9]+(-[a-z0-9]+)*$'),
    name VARCHAR(80) NOT NULL,
    tagline VARCHAR(160),
    color VARCHAR(9) NOT NULL DEFAULT '#0560F0',
    published BOOLEAN NOT NULL DEFAULT FALSE,
    custom_domain VARCHAR(253) UNIQUE,
    created_at TIMESTAMPTZ DEFAULT NOW(),
    updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- Produto do afiliado (link colado de qualquer programa ou vindo de uma API).
CREATE TABLE IF NOT EXISTS public.products (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    account_id UUID NOT NULL REFERENCES public.accounts(id) ON DELETE CASCADE,
    -- Ids de src/lib/channels.ts (SHOPEE, AMAZON, KIWIFY, OUTRO...). Sem CHECK para
    -- um programa novo não exigir migração; o servidor valida contra a lista.
    channel VARCHAR(30) NOT NULL,
    external_id VARCHAR(120),
    title VARCHAR(300) NOT NULL,
    price NUMERIC(12, 2),
    old_price NUMERIC(12, 2),
    image_url TEXT,
    affiliate_url TEXT NOT NULL,
    category VARCHAR(80),
    commission_pct NUMERIC(5, 2),
    created_at TIMESTAMPTZ DEFAULT NOW(),
    updated_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS public.store_products (
    store_id UUID NOT NULL REFERENCES public.stores(id) ON DELETE CASCADE,
    product_id UUID NOT NULL REFERENCES public.products(id) ON DELETE CASCADE,
    position INT NOT NULL DEFAULT 0,
    PRIMARY KEY (store_id, product_id)
);

-- Cada clique no link curto /r/<id> (base das métricas e das Dicas).
CREATE TABLE IF NOT EXISTS public.product_clicks (
    id BIGSERIAL PRIMARY KEY,
    product_id UUID NOT NULL REFERENCES public.products(id) ON DELETE CASCADE,
    store_id UUID REFERENCES public.stores(id) ON DELETE SET NULL,
    source VARCHAR(30),
    created_at TIMESTAMPTZ DEFAULT NOW()
);
CREATE INDEX IF NOT EXISTS idx_product_clicks_product ON public.product_clicks (product_id, created_at DESC);

-- Vendas de todos os canais: conversões vindas das APIs dos programas e vendas lançadas à mão.
CREATE TABLE IF NOT EXISTS public.sales (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    account_id UUID NOT NULL REFERENCES public.accounts(id) ON DELETE CASCADE,
    channel VARCHAR(30) NOT NULL,
    product_id UUID REFERENCES public.products(id) ON DELETE SET NULL,
    description VARCHAR(300),
    amount NUMERIC(12, 2) NOT NULL DEFAULT 0,
    commission NUMERIC(12, 2),
    external_id VARCHAR(120),
    sold_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    created_at TIMESTAMPTZ DEFAULT NOW(),
    UNIQUE (channel, external_id)
);
CREATE INDEX IF NOT EXISTS idx_sales_account ON public.sales (account_id, sold_at DESC);

-- Dicas da IA geradas toda semana.
CREATE TABLE IF NOT EXISTS public.weekly_tips (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    account_id UUID NOT NULL REFERENCES public.accounts(id) ON DELETE CASCADE,
    week_start DATE NOT NULL,
    tips JSONB NOT NULL DEFAULT '[]'::jsonb,
    created_at TIMESTAMPTZ DEFAULT NOW(),
    UNIQUE (account_id, week_start)
);

-- Só o servidor (service role) acessa.
DO $$
DECLARE t TEXT;
BEGIN
  FOREACH t IN ARRAY ARRAY['accounts','affiliate_accounts','stores','products','store_products','product_clicks','sales','weekly_tips'] LOOP
    EXECUTE format('ALTER TABLE public.%I ENABLE ROW LEVEL SECURITY', t);
    EXECUTE format('DROP POLICY IF EXISTS %I ON public.%I', t || '_deny_all', t);
    EXECUTE format('CREATE POLICY %I ON public.%I FOR ALL TO anon, authenticated USING (false) WITH CHECK (false)', t || '_deny_all', t);
  END LOOP;
END $$;
