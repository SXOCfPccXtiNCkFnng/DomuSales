import { timingSafeEqual } from 'node:crypto';
import { NextRequest, NextResponse } from 'next/server';
import { revalidatePath } from 'next/cache';
import { supabaseAdmin } from '@/lib/supabase';
import { asaasWebhookToken, isPaidStatus, type AsaasPayment } from '@/lib/billing/asaas';
import { markPaid, type SubscriptionRow } from '@/lib/billing/access';

export const dynamic = 'force-dynamic';

/**
 * Avisos do Asaas (configurar em Asaas → Integrações → Webhooks, com o mesmo token de
 * ASAAS_WEBHOOK_TOKEN). A mesma conta Asaas pode servir o PainelDomu: aviso de assinatura
 * que não é daqui é ignorado com 200.
 *
 * PAYMENT_CONFIRMED / PAYMENT_RECEIVED → libera o mês. PAYMENT_OVERDUE → atrasada.
 * PAYMENT_CREATED → guarda a cobrança nova (para o botão "Pagar"). SUBSCRIPTION_DELETED → cancelada.
 */

function tokenOk(req: NextRequest): boolean {
  const expected = asaasWebhookToken();
  const got = req.headers.get('asaas-access-token') ?? '';
  if (!expected || !got) return false;
  const a = Buffer.from(expected);
  const b = Buffer.from(got);
  return a.length === b.length && timingSafeEqual(a, b);
}

type Payload = { id?: string; event?: string; payment?: AsaasPayment; subscription?: { id?: string } };

export async function POST(req: NextRequest) {
  if (!tokenOk(req)) return new NextResponse(null, { status: 401 });
  const db = supabaseAdmin();
  if (!db) return NextResponse.json({ ok: true });

  let body: Payload;
  try {
    body = (await req.json()) as Payload;
  } catch {
    return new NextResponse(null, { status: 400 });
  }
  const event = String(body.event ?? '');
  const payment = body.payment;
  const subscriptionId = payment?.subscription ?? body.subscription?.id ?? null;
  if (!subscriptionId) return NextResponse.json({ ok: true, ignored: 'sem assinatura' });

  const { data: sub } = await db.from('subscriptions').select('*').eq('asaas_subscription_id', subscriptionId).maybeSingle<SubscriptionRow>();
  if (!sub) return NextResponse.json({ ok: true, ignored: 'assinatura de outro sistema' });

  // O Asaas pode repetir o mesmo aviso: processa uma vez só.
  const eventId = (body.id || `${event}:${payment?.id ?? subscriptionId}:${payment?.status ?? ''}`).slice(0, 120);
  const { error: dup } = await db.from('billing_events').insert({ event_id: eventId });
  if (dup) return NextResponse.json({ ok: true, duplicate: true });

  const now = new Date().toISOString();
  switch (event) {
    case 'PAYMENT_CONFIRMED':
    case 'PAYMENT_RECEIVED':
      if (payment && isPaidStatus(payment.status)) await markPaid(db, sub, payment);
      break;
    case 'PAYMENT_OVERDUE':
      if (sub.status !== 'CANCELED') {
        await db
          .from('subscriptions')
          .update({
            status: sub.status === 'PENDING' ? 'PENDING' : 'OVERDUE',
            current_payment_id: payment?.id ?? sub.current_payment_id,
            invoice_url: payment?.invoiceUrl ?? sub.invoice_url,
            updated_at: now,
          })
          .eq('account_id', sub.account_id);
      }
      break;
    case 'PAYMENT_CREATED':
      if (payment && !isPaidStatus(payment.status)) {
        await db
          .from('subscriptions')
          .update({ current_payment_id: payment.id, invoice_url: payment.invoiceUrl ?? null, updated_at: now })
          .eq('account_id', sub.account_id);
      }
      break;
    case 'PAYMENT_REFUNDED':
    case 'PAYMENT_CHARGEBACK_REQUESTED':
      // Estorno: o mês deixa de estar pago.
      await db
        .from('subscriptions')
        .update({ status: sub.status === 'CANCELED' ? 'CANCELED' : 'OVERDUE', paid_until: now.slice(0, 10), updated_at: now })
        .eq('account_id', sub.account_id);
      break;
    case 'SUBSCRIPTION_DELETED':
    case 'SUBSCRIPTION_INACTIVATED':
      await db
        .from('subscriptions')
        .update({ status: 'CANCELED', canceled_at: sub.canceled_at ?? now, current_payment_id: null, invoice_url: null, updated_at: now })
        .eq('account_id', sub.account_id);
      break;
    default:
      break;
  }
  revalidatePath('/painel', 'layout');
  return NextResponse.json({ ok: true });
}
