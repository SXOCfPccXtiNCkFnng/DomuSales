-- Conta nova precisa escolher o plano depois do primeiro login (pagamento Asaas depois).
-- Contas que já existiam contam como já escolhidas, para não forçar a tela de novo.

ALTER TABLE public.accounts
  ADD COLUMN IF NOT EXISTS plan_chosen_at TIMESTAMPTZ;

UPDATE public.accounts
SET plan_chosen_at = COALESCE(plan_chosen_at, created_at, NOW())
WHERE plan_chosen_at IS NULL;
