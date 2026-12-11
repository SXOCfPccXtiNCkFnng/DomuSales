import type { Metadata } from 'next';
import { redirect } from 'next/navigation';
import PlanPicker from '@/components/auth/PlanPicker';
import { authEnabled, currentAccount, demoPlanChosen } from '@/lib/auth/session';
import { parsePlan } from '@/lib/auth/rules';
import { billingEnabled } from '@/lib/billing/asaas';

export const metadata: Metadata = { title: 'Escolher plano · Domu Sales', robots: { index: false } };

/**
 * Conta nova, depois do login: escolhe Inicial, Essencial ou Pro.
 * Sem sessão (e com banco ligado) volta para o login.
 */
export default async function EscolherPlanoPage() {
  const demo = !authEnabled();
  const account = await currentAccount();

  if (!demo) {
    if (!account) redirect('/entrar?next=/escolher-plano');
    if (account.planChosen) redirect('/painel');
  } else if (await demoPlanChosen()) {
    redirect('/painel');
  }

  return <PlanPicker initial={account?.plan ?? parsePlan('ESSENCIAL')} demo={demo} billing={billingEnabled()} />;
}
