-- Números do painel de verdade: cliques, visitas e vendas somados no banco.
-- Rodar depois de 0005_account_settings.sql.
-- Os dias são contados no horário de Brasília (America/Sao_Paulo).

-- Visitas à loja: um contador por loja e por dia (sem guardar quem visitou).
CREATE TABLE IF NOT EXISTS public.store_visits (
    store_id UUID NOT NULL REFERENCES public.stores(id) ON DELETE CASCADE,
    day DATE NOT NULL,
    visits INT NOT NULL DEFAULT 0,
    PRIMARY KEY (store_id, day)
);

ALTER TABLE public.store_visits ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS store_visits_deny_all ON public.store_visits;
CREATE POLICY store_visits_deny_all ON public.store_visits FOR ALL TO anon, authenticated USING (false) WITH CHECK (false);

CREATE INDEX IF NOT EXISTS idx_product_clicks_store ON public.product_clicks (store_id, created_at DESC);
CREATE INDEX IF NOT EXISTS idx_products_account ON public.products (account_id);

-- Soma uma visita (só lojas no ar). Chamado pelo servidor quando a página da loja abre.
CREATE OR REPLACE FUNCTION public.count_store_visit(p_slug TEXT)
RETURNS VOID LANGUAGE sql SECURITY DEFINER SET search_path = public AS $$
  INSERT INTO public.store_visits (store_id, day, visits)
  SELECT id, (NOW() AT TIME ZONE 'America/Sao_Paulo')::date, 1
  FROM public.stores WHERE slug = p_slug AND published
  ON CONFLICT (store_id, day) DO UPDATE SET visits = public.store_visits.visits + 1;
$$;

-- Registra um clique no /r/<id>. A loja vem do endereço dela (opcional) e precisa ter o produto.
CREATE OR REPLACE FUNCTION public.register_click(p_product UUID, p_store_slug TEXT, p_source TEXT)
RETURNS VOID LANGUAGE sql SECURITY DEFINER SET search_path = public AS $$
  INSERT INTO public.product_clicks (product_id, store_id, source)
  SELECT p.id,
         (SELECT s.id FROM public.stores s JOIN public.store_products sp ON sp.store_id = s.id
           WHERE s.slug = p_store_slug AND sp.product_id = p.id LIMIT 1),
         LEFT(p_source, 30)
  FROM public.products p WHERE p.id = p_product;
$$;

-- Histórico diário por canal de uma conta: cliques e vendas (base de todas as telas de números).
-- Venda própria (ESTOQUE_PROPRIO, PRESENCIAL): o ganho é o valor inteiro.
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
           SUM(CASE WHEN sa.channel IN ('ESTOQUE_PROPRIO', 'PRESENCIAL') THEN sa.amount ELSE COALESCE(sa.commission, 0) END) AS earnings
    FROM public.sales sa
    WHERE sa.account_id = p_account AND sa.sold_at >= (SELECT d FROM since)::timestamp AT TIME ZONE 'America/Sao_Paulo'
    GROUP BY 1, 2
  )
  SELECT COALESCE(c.day, s.day), COALESCE(c.channel, s.channel),
         COALESCE(c.clicks, 0), COALESCE(s.sales, 0), COALESCE(s.revenue, 0), COALESCE(s.earnings, 0)
  FROM c FULL JOIN s ON s.day = c.day AND s.channel = c.channel;
$$;

-- Cliques e vendas de cada produto da conta nos últimos p_days dias.
CREATE OR REPLACE FUNCTION public.product_stats(p_account UUID, p_days INT)
RETURNS TABLE (product_id UUID, clicks BIGINT, sales BIGINT)
LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public AS $$
  WITH since AS (SELECT NOW() - make_interval(days => p_days) AS t)
  SELECT p.id,
         (SELECT COUNT(*) FROM public.product_clicks pc WHERE pc.product_id = p.id AND pc.created_at >= (SELECT t FROM since)),
         (SELECT COUNT(*) FROM public.sales sa WHERE sa.product_id = p.id AND sa.sold_at >= (SELECT t FROM since))
  FROM public.products p WHERE p.account_id = p_account;
$$;

-- Visitas, cliques e vendas de cada loja da conta nos últimos p_days dias.
CREATE OR REPLACE FUNCTION public.store_stats(p_account UUID, p_days INT)
RETURNS TABLE (store_id UUID, visits BIGINT, clicks BIGINT, sales BIGINT)
LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public AS $$
  WITH since AS (SELECT NOW() - make_interval(days => p_days) AS t)
  SELECT st.id,
         COALESCE((SELECT SUM(v.visits) FROM public.store_visits v
                    WHERE v.store_id = st.id AND v.day > ((NOW() AT TIME ZONE 'America/Sao_Paulo')::date - p_days)), 0),
         (SELECT COUNT(*) FROM public.product_clicks pc WHERE pc.store_id = st.id AND pc.created_at >= (SELECT t FROM since)),
         (SELECT COUNT(*) FROM public.sales sa JOIN public.store_products sp ON sp.product_id = sa.product_id
           WHERE sp.store_id = st.id AND sa.sold_at >= (SELECT t FROM since))
  FROM public.stores st WHERE st.account_id = p_account;
$$;

-- Só o servidor (service role) chama estas funções.
REVOKE ALL ON FUNCTION public.count_store_visit(TEXT) FROM PUBLIC, anon, authenticated;
REVOKE ALL ON FUNCTION public.register_click(UUID, TEXT, TEXT) FROM PUBLIC, anon, authenticated;
REVOKE ALL ON FUNCTION public.painel_history(UUID, INT) FROM PUBLIC, anon, authenticated;
REVOKE ALL ON FUNCTION public.product_stats(UUID, INT) FROM PUBLIC, anon, authenticated;
REVOKE ALL ON FUNCTION public.store_stats(UUID, INT) FROM PUBLIC, anon, authenticated;
