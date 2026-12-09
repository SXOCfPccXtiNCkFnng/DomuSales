'use server';

import { cookies } from 'next/headers';
import { redirect } from 'next/navigation';
import { supabaseAdmin } from '@/lib/supabase';
import { billingEnabled } from '@/lib/billing/asaas';
import { DEMO_PLAN_COOKIE, parsePlan, type Plan } from './rules';
import { currentAccount } from './session';

export type PlanPickState = { error?: string };

/**
 * Conta nova escolhe o plano.
 * Com a cobrança ligada (ASAAS_API_KEY), segue para o pagamento (/assinatura): o painel só
 * abre quando o pagamento cai. Sem cobrança, só grava o plano e libera o painel.
 */
export async function choosePlanAction(_prev: PlanPickState, data: FormData): Promise<PlanPickState> {
  const plan = parsePlan(data.get('plan')) as Plan;
  const db = supabaseAdmin();

  if (!db) {
    const jar = await cookies();
    jar.set(DEMO_PLAN_COOKIE, plan, {
      httpOnly: true,
      secure: process.env.NODE_ENV === 'production',
      sameSite: 'lax',
      path: '/',
      maxAge: 60 * 60 * 24 * 30,
    });
    redirect('/painel');
  }

  const account = await currentAccount();
  if (!account) redirect('/entrar?next=/escolher-plano');
  if (account.planChosen) redirect('/painel');

  if (billingEnabled()) redirect(`/assinatura?plano=${plan}`);

  const { error } = await db.from('accounts').update({ plan, plan_chosen_at: new Date().toISOString() }).eq('id', account.id);
  if (error) return { error: 'Não conseguimos salvar o plano agora. Tente de novo em instantes.' };
  redirect('/painel');
}
