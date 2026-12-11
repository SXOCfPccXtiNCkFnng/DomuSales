import 'server-only';
import { cache } from 'react';
import type { SupabaseClient } from '@supabase/supabase-js';
import { supabaseAdmin } from '@/lib/supabase';
import type { Account } from '@/lib/auth/session';
import { isAdminEmail } from '@/lib/interno/guard';
import { billingEnabled, type AsaasPayment } from './asaas';
import { consumeCouponMonth } from './coupons';

/**
 * Quem entra no painel quando a cobrança está ligada:
 * - assinatura ACTIVE, ou paga até hoje (paid_until);
 * - atrasada (OVERDUE): ainda entra por GRACE_DAYS depois do vencimento, com aviso;
 * - cancelada: entra até o fim do mês já pago;
 * - meses grátis por cupom (FREE): entra até paid_until (ou sempre, se for para sempre);
 * - conta liberada (billing_exempt) ou admin da plataforma: sempre entra.
 * Sem ASAAS_API_KEY, nada disso vale (a escolha do plano é grátis, como antes).
 */

export const GRACE_DAYS = 5;

/** FREE: meses grátis por cupom (paid_until = fim do período grátis; NULL = para sempre). */
export type SubStatus = 'PENDING' | 'ACTIVE' | 'OVERDUE' | 'CANCELED' | 'FREE';

/** Aviso no painel quando faltam estes dias para acabar o período grátis. */
export const FREE_WARN_DAYS = 7;
export type SubscriptionRow = {
  account_id: string;
  plan: string;
  status: SubStatus;
  billing_type: string;
  value: number;
  asaas_customer_id: string | null;
  asaas_subscription_id: string | null;
  current_payment_id: string | null;
  invoice_url: string | null;
  paid_until: string | null;
  canceled_at: string | null;
  coupon_code?: string | null;
  coupon_months_left?: number | null;
  coupon_last_payment_id?: string | null;
  /** MONTHLY | YEARLY (migração 0020; sem ela, sempre mensal). */
  cycle?: string | null;
  /** Quando a garantia de 7 dias devolveu o valor (uma vez por conta). */
  refunded_at?: string | null;
};

const today = () => new Date().toISOString().slice(0, 10);

export function addDays(isoDate: string, days: number): string {
  const d = new Date(`${isoDate}T12:00:00Z`);
  d.setUTCDate(d.getUTCDate() + days);
  return d.toISOString().slice(0, 10);
}

export function addMonths(isoDate: string, months: number): string {
  let d = isoDate;
  for (let i = 0; i < months; i++) d = addMonth(d);
  return d;
}

export function addMonth(isoDate: string): string {
  const d = new Date(`${isoDate}T12:00:00Z`);
  const day = d.getUTCDate();
  d.setUTCMonth(d.getUTCMonth() + 1);
  // 31/01 + 1 mês = 28/02 (não pula para março).
  if (d.getUTCDate() < day) d.setUTCDate(0);
  return d.toISOString().slice(0, 10);
}

export async function getSubscription(db: SupabaseClient, accountId: string): Promise<SubscriptionRow | null> {
  const { data } = await db.from('subscriptions').select('*').eq('account_id', accountId).maybeSingle<SubscriptionRow>();
  return data ?? null;
}

export type Access =
  { ok: true; warn?: 'overdue' | 'canceled' | 'free_ending'; sub: SubscriptionRow | null } | { ok: false; reason: 'none' | 'pending' | 'expired'; sub: SubscriptionRow | null };

export const billingAccess = cache(async (account: Account | null): Promise<Access> => {
  const db = supabaseAdmin();
  if (!db || !account || !billingEnabled()) return { ok: true, sub: null };
  if (isAdminEmail(account.email)) return { ok: true, sub: null };
  const [{ data: acc }, sub] = await Promise.all([
    db.from('accounts').select('billing_exempt').eq('id', account.id).maybeSingle<{ billing_exempt: boolean }>(),
    getSubscription(db, account.id),
  ]);
  if (acc?.billing_exempt) return { ok: true, sub };
  if (!sub) return { ok: false, reason: 'none', sub };
  const paidOk = Boolean(sub.paid_until && sub.paid_until >= today());
  if (sub.status === 'FREE') {
    if (!sub.paid_until) return { ok: true, sub };
    if (!paidOk) return { ok: false, reason: 'expired', sub };
    return sub.paid_until <= addDays(today(), FREE_WARN_DAYS) ? { ok: true, warn: 'free_ending', sub } : { ok: true, sub };
  }
  if (sub.status === 'ACTIVE') return paidOk || !sub.paid_until ? { ok: true, sub } : { ok: true, warn: 'overdue', sub };
  if (sub.status === 'OVERDUE') {
    const grace = sub.paid_until && addDays(sub.paid_until, GRACE_DAYS) >= today();
    return grace ? { ok: true, warn: 'overdue', sub } : { ok: false, reason: 'expired', sub };
  }
  if (sub.status === 'CANCELED') return paidOk ? { ok: true, warn: 'canceled', sub } : { ok: false, reason: 'expired', sub };
  // PENDING: esperando o primeiro pagamento (ou troca de forma de pagamento com mês já pago).
  return paidOk ? { ok: true, sub } : { ok: false, reason: 'pending', sub };
});

/**
 * Pagamento confirmado: libera o plano por um mês (ou um ano, no anual) a partir do vencimento da cobrança.
 * Chamado pelo aviso do Asaas (webhook) e pela conferência da tela de pagamento.
 */
export async function markPaid(db: SupabaseClient, sub: SubscriptionRow, payment: Pick<AsaasPayment, 'id' | 'dueDate'>): Promise<void> {
  const until = addMonths(payment.dueDate || today(), sub.cycle === 'YEARLY' ? 12 : 1);
  const paidUntil = sub.paid_until && sub.paid_until > until ? sub.paid_until : until;
  await db
    .from('subscriptions')
    .update({
      status: 'ACTIVE',
      paid_until: paidUntil,
      current_payment_id: sub.current_payment_id === payment.id ? null : sub.current_payment_id,
      invoice_url: sub.current_payment_id === payment.id ? null : sub.invoice_url,
      updated_at: new Date().toISOString(),
    })
    .eq('account_id', sub.account_id);
  const { data: acc } = await db.from('accounts').select('plan_chosen_at').eq('id', sub.account_id).maybeSingle<{ plan_chosen_at: string | null }>();
  await db
    .from('accounts')
    .update({ plan: sub.plan, plan_chosen_at: acc?.plan_chosen_at ?? new Date().toISOString() })
    .eq('id', sub.account_id);
  await consumeCouponMonth(db, sub.account_id, payment.id);
}
