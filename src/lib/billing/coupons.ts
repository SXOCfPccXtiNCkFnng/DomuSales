import 'server-only';
import type { SupabaseClient } from '@supabase/supabase-js';
import type { Plan } from '@/lib/auth/rules';
import { planById } from '@/lib/plans';
import { updateSubscription } from './asaas';
import type { SubscriptionRow } from './access';
import { MIN_CHARGE, discounted, normalizeCode, type CouponKind, type CouponTerms } from './rules';

/**
 * Cupons de desconto da assinatura. Criados no /interno → Cupons.
 * O desconto vai no próprio valor da assinatura no Asaas; quando acabam os meses do cupom,
 * o valor volta ao preço cheio (consumeCouponMonth, chamado a cada pagamento confirmado).
 */

export type CouponRow = {
  code: string;
  kind: CouponKind;
  amount: number;
  months: number | null;
  plan: string | null;
  max_uses: number | null;
  expires_on: string | null;
  active: boolean;
  note: string | null;
  created_at: string;
};

const today = () => new Date().toISOString().slice(0, 10);
const terms = (c: CouponRow): CouponTerms => ({ code: c.code, kind: c.kind, amount: Number(c.amount), months: c.months, plan: c.plan });

/** Quantas contas (fora `exceptAccount`) já pagaram com o cupom (ou estão nos meses grátis dele). */
export async function couponUses(db: SupabaseClient, code: string, exceptAccount?: string): Promise<number> {
  let q = db.from('subscriptions').select('account_id', { count: 'exact', head: true }).eq('coupon_code', code).or('paid_until.not.is.null,status.eq.FREE');
  if (exceptAccount) q = q.neq('account_id', exceptAccount);
  const { count } = await q;
  return count ?? 0;
}

export type CouponCheck = { ok: true; coupon: CouponTerms; value: number } | { ok: false; error: string };

/** Confere o cupom digitado na tela de pagamento para o plano escolhido. */
export async function checkCoupon(db: SupabaseClient, rawCode: string, plan: Plan, accountId: string): Promise<CouponCheck> {
  const code = normalizeCode(rawCode);
  if (!code) return { ok: false, error: 'Digite o cupom.' };
  const { data: c } = await db.from('coupons').select('*').eq('code', code).maybeSingle<CouponRow>();
  if (!c || !c.active) return { ok: false, error: 'Cupom não encontrado. Confira as letras e os números.' };
  if (c.expires_on && c.expires_on < today()) return { ok: false, error: 'Este cupom já venceu.' };
  if (c.plan && c.plan !== plan) return { ok: false, error: `Este cupom vale só para o plano ${planById(c.plan as Plan).name}.` };
  if (c.max_uses !== null && (await couponUses(db, code, accountId)) >= c.max_uses) return { ok: false, error: 'Este cupom já foi usado o número máximo de vezes.' };
  // Meses grátis: não passa pelo Asaas, então não tem valor mínimo.
  if (c.kind === 'FREE') return { ok: true, coupon: terms(c), value: 0 };
  const value = discounted(planById(plan).price, terms(c));
  if (value < MIN_CHARGE) return { ok: false, error: 'Este cupom deixa a mensalidade abaixo do mínimo de cobrança. Fale com o suporte.' };
  return { ok: true, coupon: terms(c), value };
}

/** Valor que a assinatura deve ter agora: com o cupom (se ainda vale para este plano) ou cheio. */
export async function priceFor(db: SupabaseClient, plan: Plan, sub: Pick<SubscriptionRow, 'coupon_code' | 'coupon_months_left'> | null): Promise<number> {
  const full = planById(plan).price;
  if (!sub?.coupon_code || (sub.coupon_months_left !== null && sub.coupon_months_left !== undefined && sub.coupon_months_left <= 0)) return full;
  const { data: c } = await db.from('coupons').select('*').eq('code', sub.coupon_code).maybeSingle<CouponRow>();
  if (!c || c.kind === 'FREE' || (c.plan && c.plan !== plan)) return full;
  const value = discounted(full, terms(c));
  return value >= MIN_CHARGE ? value : full;
}

/**
 * Um pagamento confirmado gasta um mês do cupom (uma vez por cobrança, mesmo com aviso repetido).
 * No último mês com desconto, a assinatura volta ao preço cheio para as próximas cobranças.
 */
export async function consumeCouponMonth(db: SupabaseClient, accountId: string, paymentId: string): Promise<void> {
  const { data: s } = await db
    .from('subscriptions')
    .select('plan, asaas_subscription_id, coupon_code, coupon_months_left, coupon_last_payment_id')
    .eq('account_id', accountId)
    .maybeSingle<Pick<SubscriptionRow, 'plan' | 'asaas_subscription_id' | 'coupon_code' | 'coupon_months_left' | 'coupon_last_payment_id'>>();
  if (!s?.coupon_code || s.coupon_months_left === null || s.coupon_months_left === undefined || s.coupon_months_left <= 0) return;
  if (s.coupon_last_payment_id === paymentId) return;

  const left = s.coupon_months_left - 1;
  // Só grava se ninguém gastou este mês ao mesmo tempo (aviso do Asaas e conferência da tela juntos).
  const { data: changed } = await db
    .from('subscriptions')
    .update({ coupon_months_left: left, coupon_last_payment_id: paymentId })
    .eq('account_id', accountId)
    .eq('coupon_months_left', s.coupon_months_left)
    .select('account_id');
  if (!changed?.length || left > 0 || !s.asaas_subscription_id) return;

  const full = planById(s.plan as Plan).price;
  try {
    await updateSubscription(s.asaas_subscription_id, { value: full });
    await db.from('subscriptions').update({ value: full, updated_at: new Date().toISOString() }).eq('account_id', accountId);
  } catch (e) {
    console.error('[cupom] não deu para voltar a assinatura ao preço cheio', accountId, e);
  }
}
