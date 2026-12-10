-- 0014: loja do vendedor no Mercado Livre (login oficial do ML).
-- A pessoa conecta a conta de vendedor dela; os anúncios entram em seller_listings e as vendas em sales
-- (canal ML_LOJA). Um anúncio só vira produto (e conta no limite do plano) quando ela o coloca numa loja.

CREATE TABLE IF NOT EXISTS public.seller_connections (
    account_id UUID NOT NULL REFERENCES public.accounts(id) ON DELETE CASCADE,
    provider VARCHAR(30) NOT NULL DEFAULT 'MERCADO_LIVRE',
    seller_id BIGINT NOT NULL,
    nickname VARCHAR(120),
    -- Tokens cifrados com CREDENTIALS_KEY (lib/crypto/secret-box).
    access_token TEXT NOT NULL,
    refresh_token TEXT,
    expires_at TIMESTAMPTZ NOT NULL,
    status VARCHAR(20) NOT NULL DEFAULT 'CONNECTED' CHECK (status IN ('CONNECTED', 'ERROR')),
    last_sync_at TIMESTAMPTZ,
    last_error VARCHAR(300),
    created_at TIMESTAMPTZ DEFAULT NOW(),
    PRIMARY KEY (account_id, provider),
    UNIQUE (provider, seller_id)
);

CREATE TABLE IF NOT EXISTS public.seller_listings (
    account_id UUID NOT NULL REFERENCES public.accounts(id) ON DELETE CASCADE,
    provider VARCHAR(30) NOT NULL DEFAULT 'MERCADO_LIVRE',
    external_id VARCHAR(40) NOT NULL,
    title VARCHAR(300) NOT NULL,
    price NUMERIC(12, 2),
    old_price NUMERIC(12, 2),
    image_url TEXT,
    permalink TEXT NOT NULL,
    status VARCHAR(20) NOT NULL DEFAULT 'active',
    available_qty INT,
    sold_qty INT,
    synced_at TIMESTAMPTZ DEFAULT NOW(),
    PRIMARY KEY (account_id, provider, external_id)
);

CREATE INDEX IF NOT EXISTS idx_seller_listings_account ON public.seller_listings (account_id, status);

ALTER TABLE public.seller_connections ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.seller_listings ENABLE ROW LEVEL SECURITY;

-- Venda da própria loja no ML: o ganho é o valor inteiro (como ESTOQUE_PROPRIO e PRESENCIAL).
CREATE OR REPLACE FUNCTION public.painel_history(p_account UUID, p_days INT)
RETURNS TABLE (day DATE, channel TEXT, clicks BIGINT, sales BIGINT, revenue NUMERIC, earnings NUMERIC)
LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public AS $$
  WITH since AS (SELECT ((NOW() AT TIME ZONE 'America/Sao_Paulo')::date - (p_days - 1)) AS d),
  c AS (
    SELECT (pc.created_at AT TIME ZONE 'America/Sao_Paulo')::date AS day, p.channel::text AS channel, COUNT(*) AS clicks
    FROM public.product_clicks pc JOIN public.products p ON p.id = pc.product_id
    WHERE p.account_id = p_account AND pc.created_at >= (SELECT d FROM since)::timestamp AT TIME ZONE 'America/Sao_Paulo'
    GROUP BY 1, 2
  ),
  s AS (
    SELECT (sa.sold_at AT TIME ZONE 'America/Sao_Paulo')::date AS day, sa.channel::text AS channel, COUNT(*) AS sales,
           SUM(sa.amount) AS revenue,
           SUM(CASE WHEN sa.channel IN ('ESTOQUE_PROPRIO', 'PRESENCIAL', 'ML_LOJA') THEN sa.amount ELSE COALESCE(sa.commission, 0) END) AS earnings
    FROM public.sales sa
    WHERE sa.account_id = p_account AND sa.sold_at >= (SELECT d FROM since)::timestamp AT TIME ZONE 'America/Sao_Paulo'
    GROUP BY 1, 2
  )
  SELECT COALESCE(c.day, s.day), COALESCE(c.channel, s.channel),
         COALESCE(c.clicks, 0), COALESCE(s.sales, 0), COALESCE(s.revenue, 0), COALESCE(s.earnings, 0)
  FROM c FULL JOIN s ON s.day = c.day AND s.channel = c.channel;
$$;
