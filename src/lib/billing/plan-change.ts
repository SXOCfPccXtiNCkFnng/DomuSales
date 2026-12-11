import 'server-only';
import { supabaseAdmin } from '@/lib/supabase';
import type { Plan } from '@/lib/auth/rules';
import { planById } from '@/lib/plans';
import { AsaasError, updateSubscription } from './asaas';
import type { SubscriptionRow } from './access';
import { priceFor } from './coupons';

/**
 * Troca de plano com a assinatura em dia: muda o valor no Asaas (vale a partir da próxima
 * cobrança, e na cobrança em aberto, se houver) e libera o novo plano na hora.
 * Fica fora do arquivo 'use server' de propósito: recebe a assinatura já conferida pelo servidor.
 */
export async function changeSubscriptionPlan(sub: SubscriptionRow, plan: Plan): Promise<string | null> {
  const db = supabaseAdmin();
  if (!db || !sub.asaas_subscription_id) return 'Assinatura não encontrada.';
  // No anual o ano já foi pago com o valor do plano: a troca é feita pelo suporte, com a diferença calculada.
  if (sub.cycle === 'YEARLY') return 'No plano anual, a troca de plano é feita pelo suporte: escreva para contato@domutech.digital.';
  const next = planById(plan);
  // Cupom que ainda vale continua valendo no plano novo (se o cupom aceitar esse plano).
  const value = await priceFor(db, plan, sub);
  try {
    await updateSubscription(sub.asaas_subscription_id, { value, description: `Domu Sales · plano ${next.name}` });
  } catch (e) {
    return e instanceof AsaasError ? e.message : 'Não deu para trocar o plano no pagamento. Tente de novo.';
  }
  await db.from('subscriptions').update({ plan, value, updated_at: new Date().toISOString() }).eq('account_id', sub.account_id);
  return null;
}
