-- Cupom de meses grátis (FREE): libera o painel sem cobrança por N meses (ou para sempre).
-- A conta fica com a assinatura em status FREE e paid_until = fim do período grátis
-- (NULL quando é para sempre). Ver lib/billing/access.ts e redeemFreeCouponAction.

ALTER TABLE public.coupons DROP CONSTRAINT IF EXISTS coupons_kind_check;
ALTER TABLE public.coupons ADD CONSTRAINT coupons_kind_check CHECK (kind IN ('PERCENT', 'FIXED', 'FREE'));

-- O cupom grátis guarda amount = 0.
ALTER TABLE public.coupons DROP CONSTRAINT IF EXISTS coupons_amount_check;
ALTER TABLE public.coupons ADD CONSTRAINT coupons_amount_check CHECK (amount > 0 OR (kind = 'FREE' AND amount = 0));
