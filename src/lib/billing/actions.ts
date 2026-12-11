'use server';

import { revalidatePath } from 'next/cache';
import { supabaseAdmin } from '@/lib/supabase';
import { currentAccount } from '@/lib/auth/session';
import { parsePlan, type Plan } from '@/lib/auth/rules';
import { parseCycle, planById, priceFor as planPrice, storesLabel, type BillingCycle } from '@/lib/plans';
import {
  AsaasError,
  billingEnabled,
  cancelSubscription,
  createSubscription,
  findOrCreateCustomer,
  getPayment,
  isPaidStatus,
  pixQrCode,
  refundPayment,
  subscriptionPayments,
  updateSubscription,
  type BillingType,
} from './asaas';
import { addDays, addMonths, getSubscription, markPaid } from './access';
import { checkCoupon, priceFor } from './coupons';
import { couponLabel, GUARANTEE_DAYS, onlyDigits, validCpfCnpj, type CouponTerms } from './rules';

export type CheckoutResult =
  | { ok: true; method: 'PIX'; pix: { image: string | null; payload: string }; value: number }
  | { ok: true; method: 'CREDIT_CARD'; invoiceUrl: string; value: number }
  | { ok: false; error: string };

async function ctx() {
  const db = supabaseAdmin();
  if (!db || !billingEnabled()) return { error: 'A cobrança ainda não está ligada.' } as const;
  const account = await currentAccount();
  if (!account) return { error: 'Sua sessão terminou. Entre de novo.' } as const;
  return { db, account } as const;
}

const description = (plan: Plan, cycle: BillingCycle = 'MONTHLY') => `Domu Sales · plano ${planById(plan).name}${cycle === 'YEARLY' ? ' (anual)' : ''}`;

/** Cobrança em aberto da assinatura (a primeira, ou a do mês atrasado). */
async function openPayment(subscriptionId: string) {
  const list = await subscriptionPayments(subscriptionId);
  return list.filter((p) => !isPaidStatus(p.status) && ['PENDING', 'OVERDUE'].includes(p.status)).sort((a, b) => a.dueDate.localeCompare(b.dueDate))[0] ?? null;
}

/** Monta a resposta da tela: QR do Pix ou link da página segura do cartão (no Asaas). */
async function paymentView(method: BillingType, payment: { id: string; invoiceUrl?: string; value: number }): Promise<CheckoutResult> {
  if (method === 'PIX') {
    const qr = await pixQrCode(payment.id);
    if (!qr.payload) return { ok: false, error: 'O Pix ainda está sendo gerado. Tente de novo em alguns segundos.' };
    return { ok: true, method: 'PIX', pix: { image: qr.encodedImage ?? null, payload: qr.payload }, value: payment.value };
  }
  if (!payment.invoiceUrl) return { ok: false, error: 'Não deu para abrir a página do cartão. Tente de novo.' };
  return { ok: true, method: 'CREDIT_CARD', invoiceUrl: payment.invoiceUrl, value: payment.value };
}

/**
 * Começa (ou retoma) a assinatura: cria o cliente e a assinatura mensal no Asaas e devolve
 * o Pix ou o link do cartão da primeira cobrança. O painel só abre quando o pagamento cai.
 */
/** Confere o cupom na tela de pagamento (antes de gerar a cobrança). */
export async function previewCouponAction(input: {
  code: string;
  plan: string;
}): Promise<{ ok: true; coupon: CouponTerms; label: string; value: number } | { ok: false; error: string }> {
  const c = await ctx();
  if ('error' in c) return { ok: false, error: c.error! };
  const r = await checkCoupon(c.db, String(input?.code ?? ''), parsePlan(input?.plan) as Plan, c.account.id);
  return r.ok ? { ok: true, coupon: r.coupon, label: couponLabel(r.coupon), value: r.value } : r;
}

/**
 * Cupom de meses grátis: libera o plano sem cobrança, sem CPF e sem passar pelo Asaas.
 * Quando o período acaba, o painel pede a assinatura com o preço cheio.
 */
export async function redeemFreeCouponAction(input: { code: string; plan: string }): Promise<{ ok: true; message: string } | { ok: false; error: string }> {
  const plan = parsePlan(input?.plan) as Plan;
  const c = await ctx();
  if ('error' in c) return { ok: false, error: c.error! };
  const { db, account } = c;
  const check = await checkCoupon(db, String(input?.code ?? ''), plan, account.id);
  if (!check.ok) return check;
  if (check.coupon.kind !== 'FREE') return { ok: false, error: 'Este cupom dá desconto na mensalidade: siga com o pagamento.' };

  const next = planById(plan);
  const { count } = await db.from('stores').select('id', { count: 'exact', head: true }).eq('account_id', account.id);
  if ((count ?? 0) > next.stores) return { ok: false, error: `Você tem ${storesLabel(count ?? 0)}. O plano ${next.name} libera ${storesLabel(next.stores)}.` };

  const sub = await getSubscription(db, account.id);
  if (sub?.status === 'FREE') return { ok: false, error: 'Você já usou um cupom de meses grátis.' };
  if (sub?.asaas_subscription_id && (sub.status === 'ACTIVE' || sub.status === 'OVERDUE'))
    return { ok: false, error: 'Sua assinatura já está ativa. Para usar este cupom, fale com o suporte.' };
  // Assinatura criada e nunca paga: para de cobrar antes de liberar de graça.
  if (sub?.asaas_subscription_id && sub.status === 'PENDING') {
    try {
      await cancelSubscription(sub.asaas_subscription_id);
    } catch (e) {
      if (!(e instanceof AsaasError && e.status === 404)) return { ok: false, error: 'Não deu para falar com o sistema de pagamento. Tente de novo.' };
    }
  }

  // Mês já pago (assinatura cancelada que ainda vale): os meses grátis começam depois dele.
  const today = new Date().toISOString().slice(0, 10);
  const start = sub?.paid_until && sub.paid_until > today ? sub.paid_until : today;
  const until = check.coupon.months === null ? null : addMonths(start, check.coupon.months);
  const { error } = await db.from('subscriptions').upsert(
    {
      account_id: account.id,
      plan,
      status: 'FREE',
      billing_type: sub?.billing_type ?? 'PIX',
      value: 0,
      coupon_code: check.coupon.code,
      coupon_months_left: 0,
      coupon_last_payment_id: null,
      asaas_customer_id: sub?.asaas_customer_id ?? null,
      asaas_subscription_id: null,
      current_payment_id: null,
      invoice_url: null,
      paid_until: until,
      canceled_at: null,
      updated_at: new Date().toISOString(),
    },
    { onConflict: 'account_id' },
  );
  if (error) return { ok: false, error: 'Não deu para ativar o cupom. Tente de novo.' };

  const { data: acc } = await db.from('accounts').select('plan_chosen_at').eq('id', account.id).maybeSingle<{ plan_chosen_at: string | null }>();
  await db
    .from('accounts')
    .update({ plan, plan_chosen_at: acc?.plan_chosen_at ?? new Date().toISOString() })
    .eq('id', account.id);
  revalidatePath('/painel', 'layout');
  const when = until ? ` até ${new Date(`${until}T12:00:00`).toLocaleDateString('pt-BR')}` : '';
  return { ok: true, message: `Pronto: plano ${next.name} liberado de graça${when}.` };
}

export async function startCheckoutAction(input: { plan: string; cpfCnpj: string; method: string; coupon?: string; cycle?: string }): Promise<CheckoutResult> {
  const plan = parsePlan(input?.plan) as Plan;
  const cycle = parseCycle(input?.cycle);
  const method: BillingType = input?.method === 'CREDIT_CARD' ? 'CREDIT_CARD' : 'PIX';
  const doc = onlyDigits(String(input?.cpfCnpj ?? ''));
  if (!validCpfCnpj(doc)) return { ok: false, error: 'Confira o CPF (ou CNPJ): o número não está certo.' };

  const c = await ctx();
  if ('error' in c) return { ok: false, error: c.error! };
  const { db, account } = c;
  const next = planById(plan);

  const { count } = await db.from('stores').select('id', { count: 'exact', head: true }).eq('account_id', account.id);
  if ((count ?? 0) > next.stores) return { ok: false, error: `Você tem ${storesLabel(count ?? 0)}. O plano ${next.name} libera ${storesLabel(next.stores)}.` };

  try {
    const sub = await getSubscription(db, account.id);
    if (sub?.status === 'ACTIVE') return { ok: false, error: 'Sua assinatura já está em dia. Para mudar de plano, vá em Configurações.' };
    if (sub?.status === 'FREE' && !sub.paid_until) return { ok: false, error: 'Sua conta está liberada de graça, sem prazo. Não precisa pagar.' };
    // Ainda nos meses grátis: a 1ª cobrança vence no dia em que eles acabam.
    const today = new Date().toISOString().slice(0, 10);
    const firstDueDate = sub?.status === 'FREE' && sub.paid_until && sub.paid_until > today ? sub.paid_until : undefined;

    // Cupom novo digitado agora; sem ele, a assinatura retomada mantém o cupom que já tinha.
    let couponPatch: Record<string, unknown> = {};
    let value = planPrice(next, cycle);
    if (cycle === 'YEARLY') {
      // O anual já vem com 2 meses de desconto: cupom vale só no mensal.
      if (input?.coupon?.trim()) return { ok: false, error: 'O cupom vale só no plano mensal. O anual já sai com 2 meses de graça.' };
      couponPatch = { coupon_code: null, coupon_months_left: null, coupon_last_payment_id: null };
    } else if (input?.coupon?.trim()) {
      const check = await checkCoupon(db, input.coupon, plan, account.id);
      if (!check.ok) return { ok: false, error: check.error };
      if (check.coupon.kind === 'FREE') return { ok: false, error: 'Este cupom libera meses grátis: use o botão de ativar, sem pagar.' };
      value = check.value;
      couponPatch = { coupon_code: check.coupon.code, coupon_months_left: check.coupon.months, coupon_last_payment_id: null };
    } else if (sub && sub.status !== 'CANCELED' && sub.cycle !== 'YEARLY') {
      value = await priceFor(db, plan, sub);
    } else {
      couponPatch = { coupon_code: null, coupon_months_left: null, coupon_last_payment_id: null };
    }

    const { data: acc } = await db.from('accounts').select('phone').eq('id', account.id).maybeSingle<{ phone: string | null }>();
    await db.from('accounts').update({ cpf_cnpj: doc }).eq('id', account.id);
    const customer = await findOrCreateCustomer({ accountId: account.id, name: account.name, email: account.email, cpfCnpj: doc, phone: acc?.phone ?? undefined });

    let subscriptionId = sub?.status !== 'CANCELED' ? sub?.asaas_subscription_id : null;
    if (subscriptionId) {
      // Retomando: ajusta plano e forma de pagamento da assinatura que já existe.
      await updateSubscription(subscriptionId, { value, description: description(plan, cycle), billingType: method, cycle });
    } else {
      const created = await createSubscription({
        customer: customer.id,
        billingType: method,
        value,
        description: description(plan, cycle),
        accountId: account.id,
        firstDueDate,
        cycle,
      });
      subscriptionId = created.id;
    }

    const row = {
      account_id: account.id,
      plan,
      status: sub?.status === 'OVERDUE' ? 'OVERDUE' : 'PENDING',
      billing_type: method,
      value,
      ...couponPatch,
      // Coluna da 0020: só vai junto quando precisa (anual) ou quando já existe na linha.
      ...(cycle === 'YEARLY' || (sub && 'cycle' in sub) ? { cycle } : {}),
      asaas_customer_id: customer.id,
      asaas_subscription_id: subscriptionId,
      canceled_at: null,
      updated_at: new Date().toISOString(),
    };
    const { error } = await db.from('subscriptions').upsert(row, { onConflict: 'account_id' });
    if (error) return { ok: false, error: 'Não deu para salvar a assinatura. Tente de novo.' };

    // A primeira cobrança aparece logo depois de criar a assinatura.
    let payment = await openPayment(subscriptionId);
    for (let i = 0; !payment && i < 3; i++) {
      await new Promise((r) => setTimeout(r, 1200));
      payment = await openPayment(subscriptionId);
    }
    if (!payment) return { ok: false, error: 'A cobrança ainda está sendo criada. Tente de novo em alguns segundos.' };
    await db
      .from('subscriptions')
      .update({ current_payment_id: payment.id, invoice_url: payment.invoiceUrl ?? null })
      .eq('account_id', account.id);
    return paymentView(method, payment);
  } catch (e) {
    const msg = e instanceof AsaasError ? e.message : 'Não deu para falar com o sistema de pagamento. Tente de novo.';
    return { ok: false, error: msg };
  }
}

/** A tela de pagamento pergunta de tempos em tempos: já caiu? (funciona mesmo sem o aviso do Asaas.) */
export async function checkPaymentAction(): Promise<{ paid: boolean }> {
  const c = await ctx();
  if ('error' in c) return { paid: false };
  const sub = await getSubscription(c.db, c.account.id);
  if (!sub) return { paid: false };
  if (sub.status === 'ACTIVE' && !sub.current_payment_id) return { paid: true };
  if (!sub.current_payment_id) return { paid: false };
  try {
    const payment = await getPayment(sub.current_payment_id);
    if (!isPaidStatus(payment.status)) return { paid: false };
    await markPaid(c.db, sub, payment);
    revalidatePath('/painel', 'layout');
    return { paid: true };
  } catch {
    return { paid: false };
  }
}

/** Pix ou link do cartão da cobrança em aberto (mês atrasado, ou pagamento que ficou para depois). */
export async function openInvoiceAction(): Promise<CheckoutResult> {
  const c = await ctx();
  if ('error' in c) return { ok: false, error: c.error! };
  const sub = await getSubscription(c.db, c.account.id);
  if (!sub?.asaas_subscription_id) return { ok: false, error: 'Nenhuma cobrança em aberto.' };
  try {
    const payment = await openPayment(sub.asaas_subscription_id);
    if (!payment) return { ok: false, error: 'Nenhuma cobrança em aberto.' };
    await c.db
      .from('subscriptions')
      .update({ current_payment_id: payment.id, invoice_url: payment.invoiceUrl ?? null })
      .eq('account_id', c.account.id);
    return paymentView(sub.billing_type === 'CREDIT_CARD' ? 'CREDIT_CARD' : 'PIX', payment);
  } catch (e) {
    return { ok: false, error: e instanceof AsaasError ? e.message : 'Não deu para abrir a cobrança. Tente de novo.' };
  }
}

/**
 * Garantia de 7 dias: a 1ª cobrança paga há até GUARANTEE_DAYS dias, numa conta que nunca usou a garantia.
 * Devolve a cobrança a reembolsar, ou null.
 */
async function guaranteePayment(sub: NonNullable<Awaited<ReturnType<typeof getSubscription>>>) {
  if (!sub.asaas_subscription_id || sub.refunded_at) return null;
  const paid = (await subscriptionPayments(sub.asaas_subscription_id)).filter((p) => isPaidStatus(p.status));
  if (paid.length !== 1) return null;
  const p = paid[0];
  const day = (p.paymentDate || p.confirmedDate || p.clientPaymentDate || p.dueDate || '').slice(0, 10);
  const today = new Date().toISOString().slice(0, 10);
  return day && addDays(day, GUARANTEE_DAYS) >= today ? p : null;
}

/** Pode usar a garantia agora? (a tela de Configurações mostra o aviso antes de cancelar) */
export async function guaranteeInfoAction(): Promise<{ eligible: boolean; value: number | null }> {
  const c = await ctx();
  if ('error' in c) return { eligible: false, value: null };
  const sub = await getSubscription(c.db, c.account.id);
  if (!sub || sub.status === 'CANCELED' || sub.status === 'FREE') return { eligible: false, value: null };
  try {
    const p = await guaranteePayment(sub);
    return p ? { eligible: true, value: p.value } : { eligible: false, value: null };
  } catch {
    return { eligible: false, value: null };
  }
}

/**
 * Cancela a assinatura: não cobra mais; o acesso continua até o fim do período já pago.
 * Dentro da garantia (7 dias do 1º pagamento), devolve o valor e o acesso acaba na hora.
 */
export async function cancelSubscriptionAction(input: { confirm: string }): Promise<{ ok: true; message: string } | { ok: false; error: string }> {
  if (
    String(input?.confirm ?? '')
      .trim()
      .toUpperCase() !== 'CANCELAR'
  )
    return { ok: false, error: 'Digite CANCELAR para confirmar.' };
  const c = await ctx();
  if ('error' in c) return { ok: false, error: c.error! };
  const sub = await getSubscription(c.db, c.account.id);
  if (!sub?.asaas_subscription_id || sub.status === 'CANCELED') return { ok: false, error: 'Não há assinatura ativa para cancelar.' };
  let refund: Awaited<ReturnType<typeof guaranteePayment>> = null;
  try {
    refund = await guaranteePayment(sub);
  } catch {
    refund = null;
  }
  try {
    await cancelSubscription(sub.asaas_subscription_id);
  } catch (e) {
    if (!(e instanceof AsaasError && e.status === 404)) return { ok: false, error: e instanceof AsaasError ? e.message : 'Não deu para cancelar agora. Tente de novo.' };
  }
  if (refund) {
    try {
      await refundPayment(refund.id);
    } catch (e) {
      console.error('[garantia] não deu para devolver', sub.account_id, e);
      refund = null;
    }
  }
  if (refund) {
    const now = new Date().toISOString();
    const ended = { status: 'CANCELED', canceled_at: now, current_payment_id: null, invoice_url: null, paid_until: addDays(now.slice(0, 10), -1) };
    // refunded_at é da 0020; sem ela, grava o resto.
    const { error } = await c.db
      .from('subscriptions')
      .update({ ...ended, refunded_at: now })
      .eq('account_id', c.account.id);
    if (error) await c.db.from('subscriptions').update(ended).eq('account_id', c.account.id);
    revalidatePath('/painel', 'layout');
    const how = refund.billingType === 'CREDIT_CARD' ? 'O estorno aparece na fatura do cartão.' : 'O Pix volta para a sua conta em até 1 dia útil.';
    return {
      ok: true,
      message: `Assinatura cancelada pela garantia de ${GUARANTEE_DAYS} dias: devolvemos ${refund.value.toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' })}. ${how}`,
    };
  }
  await c.db
    .from('subscriptions')
    .update({ status: 'CANCELED', canceled_at: new Date().toISOString(), current_payment_id: null, invoice_url: null })
    .eq('account_id', c.account.id);
  revalidatePath('/painel', 'layout');
  const until = sub.paid_until ? new Date(`${sub.paid_until}T12:00:00`).toLocaleDateString('pt-BR') : null;
  return { ok: true, message: until ? `Assinatura cancelada. Você continua usando até ${until}.` : 'Assinatura cancelada.' };
}
