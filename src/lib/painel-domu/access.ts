import 'server-only';
import { supabaseAdmin } from '@/lib/supabase';
import { billingAccess } from '@/lib/billing/access';
import type { Plan } from '@/lib/auth/rules';

/**
 * A conta pode usar o WhatsApp (atendente e disparos)? Plano Pro e assinatura em dia
 * (mesma regra do painel: tolerância de atraso, isenção e admin). O PainelDomu pergunta
 * isto antes de responder ou disparar, então mudar de plano ou parar de pagar desliga sozinho.
 */
export async function whatsappAllowed(accountId: string): Promise<{ exists: boolean; allowed: boolean; reason?: string }> {
  const db = supabaseAdmin();
  if (!db) return { exists: false, allowed: false };
  const { data } = await db
    .from('accounts')
    .select('id, name, email, plan, plan_chosen_at')
    .eq('id', accountId)
    .maybeSingle<{ id: string; name: string; email: string; plan: Plan; plan_chosen_at: string | null }>();
  if (!data) return { exists: false, allowed: false };
  if (data.plan !== 'PRO') return { exists: true, allowed: false, reason: 'plano' };
  const access = await billingAccess({ id: data.id, name: data.name, email: data.email, plan: data.plan, planChosen: Boolean(data.plan_chosen_at) });
  return access.ok ? { exists: true, allowed: true } : { exists: true, allowed: false, reason: 'pagamento' };
}
