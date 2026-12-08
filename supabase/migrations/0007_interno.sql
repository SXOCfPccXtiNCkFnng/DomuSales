-- Painel interno (/interno): números da operação inteira (todas as contas).
-- Rodar depois de 0006_metrics.sql. Só o servidor (service role) chama estas funções.
-- Os dias são contados no horário de Brasília (America/Sao_Paulo).

-- Série diária: cadastros, visitas, cliques e vendas lançadas.
CREATE OR REPLACE FUNCTION public.interno_daily(p_days INT)
RETURNS TABLE (day DATE, signups BIGINT, visits BIGINT, clicks BIGINT, sales BIGINT, amount NUMERIC)
LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public AS $$
  WITH d AS (
    SELECT generate_series(
      (NOW() AT TIME ZONE 'America/Sao_Paulo')::date - (LEAST(GREATEST(p_days, 1), 366) - 1),
      (NOW() AT TIME ZONE 'America/Sao_Paulo')::date,
      INTERVAL '1 day'
    )::date AS day
  ),
  since AS (SELECT MIN(d.day) AS first_day, MIN(d.day)::timestamp AT TIME ZONE 'America/Sao_Paulo' AS t FROM d)
  SELECT d.day,
         COALESCE(a.n, 0), COALESCE(v.n, 0), COALESCE(c.n, 0), COALESCE(s.n, 0), COALESCE(s.amt, 0)
  FROM d
  LEFT JOIN (SELECT (x.created_at AT TIME ZONE 'America/Sao_Paulo')::date AS day, COUNT(*) AS n
               FROM public.accounts x WHERE x.created_at >= (SELECT t FROM since) GROUP BY 1) a ON a.day = d.day
  LEFT JOIN (SELECT x.day, SUM(x.visits)::bigint AS n
               FROM public.store_visits x WHERE x.day >= (SELECT first_day FROM since) GROUP BY 1) v ON v.day = d.day
  LEFT JOIN (SELECT (x.created_at AT TIME ZONE 'America/Sao_Paulo')::date AS day, COUNT(*) AS n
               FROM public.product_clicks x WHERE x.created_at >= (SELECT t FROM since) GROUP BY 1) c ON c.day = d.day
  LEFT JOIN (SELECT (x.sold_at AT TIME ZONE 'America/Sao_Paulo')::date AS day, COUNT(*) AS n, SUM(x.amount) AS amt
               FROM public.sales x WHERE x.sold_at >= (SELECT t FROM since) GROUP BY 1) s ON s.day = d.day
  ORDER BY d.day;
$$;

-- Contas com o uso de cada uma (lojas, produtos, cliques e vendas dos últimos 30 dias).
CREATE OR REPLACE FUNCTION public.interno_accounts(p_search TEXT, p_limit INT)
RETURNS TABLE (
  id UUID, name TEXT, email TEXT, plan TEXT, phone TEXT, created_at TIMESTAMPTZ, last_login_at TIMESTAMPTZ,
  locked_until TIMESTAMPTZ, stores BIGINT, published_stores BIGINT, products BIGINT, own_products BIGINT,
  clicks_30 BIGINT, sales_30 BIGINT, sessions BIGINT
)
LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public AS $$
  SELECT a.id, a.name::text, a.email::text, a.plan::text, a.phone::text, a.created_at, a.last_login_at, a.locked_until,
         (SELECT COUNT(*) FROM public.stores s WHERE s.account_id = a.id),
         (SELECT COUNT(*) FROM public.stores s WHERE s.account_id = a.id AND s.published),
         (SELECT COUNT(*) FROM public.products p WHERE p.account_id = a.id),
         (SELECT COUNT(*) FROM public.products p WHERE p.account_id = a.id AND p.channel = 'ESTOQUE_PROPRIO'),
         (SELECT COUNT(*) FROM public.product_clicks pc JOIN public.products p ON p.id = pc.product_id
           WHERE p.account_id = a.id AND pc.created_at >= NOW() - INTERVAL '30 days'),
         (SELECT COUNT(*) FROM public.sales sa WHERE sa.account_id = a.id AND sa.sold_at >= NOW() - INTERVAL '30 days'),
         (SELECT COUNT(*) FROM public.sessions se WHERE se.account_id = a.id AND se.expires_at > NOW())
  FROM public.accounts a
  WHERE COALESCE(p_search, '') = ''
     OR a.name ILIKE '%' || p_search || '%'
     OR a.email ILIKE '%' || p_search || '%'
  ORDER BY a.created_at DESC
  LIMIT LEAST(GREATEST(COALESCE(p_limit, 200), 1), 2000);
$$;

-- Lojas de todas as contas, com dona, produtos, visitas e cliques.
CREATE OR REPLACE FUNCTION public.interno_stores(p_search TEXT, p_limit INT)
RETURNS TABLE (
  id UUID, slug TEXT, name TEXT, color TEXT, published BOOLEAN, created_at TIMESTAMPTZ, updated_at TIMESTAMPTZ,
  account_id UUID, owner_name TEXT, owner_email TEXT, owner_plan TEXT, products BIGINT, own_products BIGINT,
  visits_7 BIGINT, clicks_7 BIGINT, visits_30 BIGINT, clicks_30 BIGINT
)
LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public AS $$
  WITH today AS (SELECT (NOW() AT TIME ZONE 'America/Sao_Paulo')::date AS d)
  SELECT s.id, s.slug::text, s.name::text, s.color::text, s.published, s.created_at, s.updated_at,
         a.id, a.name::text, a.email::text, a.plan::text,
         (SELECT COUNT(*) FROM public.store_products sp WHERE sp.store_id = s.id),
         (SELECT COUNT(*) FROM public.store_products sp JOIN public.products p ON p.id = sp.product_id
           WHERE sp.store_id = s.id AND p.channel = 'ESTOQUE_PROPRIO'),
         COALESCE((SELECT SUM(v.visits) FROM public.store_visits v WHERE v.store_id = s.id AND v.day > (SELECT d FROM today) - 7), 0)::bigint,
         (SELECT COUNT(*) FROM public.product_clicks pc WHERE pc.store_id = s.id AND pc.created_at >= NOW() - INTERVAL '7 days'),
         COALESCE((SELECT SUM(v.visits) FROM public.store_visits v WHERE v.store_id = s.id AND v.day > (SELECT d FROM today) - 30), 0)::bigint,
         (SELECT COUNT(*) FROM public.product_clicks pc WHERE pc.store_id = s.id AND pc.created_at >= NOW() - INTERVAL '30 days')
  FROM public.stores s JOIN public.accounts a ON a.id = s.account_id
  WHERE COALESCE(p_search, '') = ''
     OR s.name ILIKE '%' || p_search || '%'
     OR s.slug ILIKE '%' || p_search || '%'
     OR a.email ILIKE '%' || p_search || '%'
  ORDER BY s.created_at DESC
  LIMIT LEAST(GREATEST(COALESCE(p_limit, 200), 1), 2000);
$$;

-- Uso de cada programa: produtos, contas, tags de afiliado, cliques e vendas nos últimos p_days dias.
-- Base para decidir a ordem das integrações.
CREATE OR REPLACE FUNCTION public.interno_channels(p_days INT)
RETURNS TABLE (channel TEXT, products BIGINT, accounts BIGINT, programs_on BIGINT, tags BIGINT, clicks BIGINT, sales BIGINT, amount NUMERIC)
LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public AS $$
  WITH ch AS (
    SELECT p.channel AS c FROM public.products p
    UNION SELECT aa.channel FROM public.affiliate_accounts aa
    UNION SELECT sa.channel FROM public.sales sa
  ),
  since AS (SELECT NOW() - make_interval(days => LEAST(GREATEST(p_days, 1), 366)) AS t)
  SELECT ch.c::text,
         (SELECT COUNT(*) FROM public.products p WHERE p.channel = ch.c),
         (SELECT COUNT(DISTINCT p.account_id) FROM public.products p WHERE p.channel = ch.c),
         (SELECT COUNT(*) FROM public.affiliate_accounts aa WHERE aa.channel = ch.c),
         (SELECT COUNT(*) FROM public.affiliate_accounts aa WHERE aa.channel = ch.c AND COALESCE(aa.affiliate_tag, '') <> ''),
         (SELECT COUNT(*) FROM public.product_clicks pc JOIN public.products p ON p.id = pc.product_id
           WHERE p.channel = ch.c AND pc.created_at >= (SELECT t FROM since)),
         (SELECT COUNT(*) FROM public.sales sa WHERE sa.channel = ch.c AND sa.sold_at >= (SELECT t FROM since)),
         COALESCE((SELECT SUM(sa.amount) FROM public.sales sa WHERE sa.channel = ch.c AND sa.sold_at >= (SELECT t FROM since)), 0)
  FROM ch;
$$;

REVOKE ALL ON FUNCTION public.interno_daily(INT) FROM PUBLIC, anon, authenticated;
REVOKE ALL ON FUNCTION public.interno_accounts(TEXT, INT) FROM PUBLIC, anon, authenticated;
REVOKE ALL ON FUNCTION public.interno_stores(TEXT, INT) FROM PUBLIC, anon, authenticated;
REVOKE ALL ON FUNCTION public.interno_channels(INT) FROM PUBLIC, anon, authenticated;
