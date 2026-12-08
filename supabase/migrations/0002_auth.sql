-- Domu Sales: login próprio (e-mail e senha), feito pelo servidor com a service role.
-- Rodar depois da 0001_init.sql.

-- E-mail sempre guardado em minúsculas (o servidor normaliza antes de gravar).
ALTER TABLE public.accounts
    ADD COLUMN IF NOT EXISTS failed_logins INT NOT NULL DEFAULT 0,
    ADD COLUMN IF NOT EXISTS locked_until TIMESTAMPTZ,
    ADD COLUMN IF NOT EXISTS last_login_at TIMESTAMPTZ,
    ADD COLUMN IF NOT EXISTS terms_accepted_at TIMESTAMPTZ;

DO $$
BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'accounts_email_lower') THEN
    ALTER TABLE public.accounts ADD CONSTRAINT accounts_email_lower CHECK (email = lower(email));
  END IF;
END $$;

-- Sessões: o cookie guarda um token aleatório; aqui fica só o hash (sha-256) dele.
CREATE TABLE IF NOT EXISTS public.sessions (
    token_hash CHAR(64) PRIMARY KEY,
    account_id UUID NOT NULL REFERENCES public.accounts(id) ON DELETE CASCADE,
    user_agent VARCHAR(300),
    expires_at TIMESTAMPTZ NOT NULL,
    created_at TIMESTAMPTZ DEFAULT NOW()
);
CREATE INDEX IF NOT EXISTS idx_sessions_account ON public.sessions (account_id);
CREATE INDEX IF NOT EXISTS idx_sessions_expires ON public.sessions (expires_at);

-- Só o servidor (service role) acessa.
ALTER TABLE public.sessions ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS sessions_deny_all ON public.sessions;
CREATE POLICY sessions_deny_all ON public.sessions FOR ALL TO anon, authenticated USING (false) WITH CHECK (false);
