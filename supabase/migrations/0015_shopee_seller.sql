-- 0015: loja do vendedor na Shopee (Shopee Open Platform). Usa as mesmas tabelas da 0014
-- (seller_connections e seller_listings com provider = 'SHOPEE'; seller_id = shop_id).
-- As vendas entram em sales com o canal SHOPEE_LOJA: venda própria, o ganho é o valor inteiro.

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
           SUM(CASE WHEN sa.channel IN ('ESTOQUE_PROPRIO', 'PRESENCIAL', 'ML_LOJA', 'SHOPEE_LOJA') THEN sa.amount ELSE COALESCE(sa.commission, 0) END) AS earnings
    FROM public.sales sa
    WHERE sa.account_id = p_account AND sa.sold_at >= (SELECT d FROM since)::timestamp AT TIME ZONE 'America/Sao_Paulo'
    GROUP BY 1, 2
  )
  SELECT COALESCE(c.day, s.day), COALESCE(c.channel, s.channel),
         COALESCE(c.clicks, 0), COALESCE(s.sales, 0), COALESCE(s.revenue, 0), COALESCE(s.earnings, 0)
  FROM c FULL JOIN s ON s.day = c.day AND s.channel = c.channel;
$$;
