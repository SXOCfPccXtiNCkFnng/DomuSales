import 'server-only';
import { supabaseAdmin } from '@/lib/supabase';
import type { Plan } from '@/lib/auth/rules';
import { planById } from '@/lib/plans';
import { AsaasError, updateSubscription } from './asaas';
import type { SubscriptionRow } from './access';

/**
 * Troca de plano com a assinatura em dia: muda o valor no Asaas (vale a partir da próxima
 * cobrança, e na cobrança em aberto, se houver) e libera o novo plano na hora.
 * Fica fora do arquivo 'use server' de propósito: recebe a assinatura já conferida pelo servidor.
 */
export async function changeSubscriptionPlan(sub: SubscriptionRow, plan: Plan): Promise<string | null> {
  const db = supabaseAdmin();
  if (!db || !sub.asaas_subscription_id) return 'Assinatura não encontrada.';
  const next = planById(plan);
  try {
    await updateSubscription(sub.asaas_subscription_id, { value: next.price, description: `Domu Sales · plano ${next.name}` });
  } catch (e) {
    return e instanceof AsaasError ? e.message : 'Não deu para trocar o plano no pagamento. Tente de novo.';
  }
  await db.from('subscriptions').update({ plan, value: next.price, updated_at: new Date().toISOString() }).eq('account_id', sub.account_id);
  return null;
}
