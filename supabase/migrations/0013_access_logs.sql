-- Registros de acesso (Marco Civil da Internet, art. 15): quem entrou, quando e de qual IP.
-- Guardados por 6 meses, em sigilo; só saem com ordem judicial. Depois disso a limpeza do
-- cron apaga (/api/cron/sincronizar). Rodar depois de 0012_product_description.sql.

-- Sem chave estrangeira de propósito: se a pessoa excluir a conta, o registro continua pelos
-- 6 meses que a lei pede (fica só o id, o e-mail usado na hora, o IP e o navegador).
CREATE TABLE IF NOT EXISTS public.access_logs (
    id BIGSERIAL PRIMARY KEY,
    account_id UUID,
    email VARCHAR(320),
    event VARCHAR(40) NOT NULL,
    ip VARCHAR(64),
    user_agent VARCHAR(300),
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
CREATE INDEX IF NOT EXISTS idx_access_logs_account ON public.access_logs (account_id, created_at DESC);
CREATE INDEX IF NOT EXISTS idx_access_logs_created ON public.access_logs (created_at);

ALTER TABLE public.access_logs ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS access_logs_deny_all ON public.access_logs;
CREATE POLICY access_logs_deny_all ON public.access_logs FOR ALL TO anon, authenticated USING (false) WITH CHECK (false);
