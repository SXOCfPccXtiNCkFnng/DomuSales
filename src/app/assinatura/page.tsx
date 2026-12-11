import type { Metadata } from 'next';
import { cookies } from 'next/headers';
import { redirect } from 'next/navigation';
import Checkout from '@/components/billing/Checkout';
import { currentAccount } from '@/lib/auth/session';
import { parsePlan, type Plan } from '@/lib/auth/rules';
import { supabaseAdmin } from '@/lib/supabase';
import { billingEnabled } from '@/lib/billing/asaas';
import { billingAccess } from '@/lib/billing/access';
import { formatCpfCnpj, normalizeCode } from '@/lib/billing/rules';

export const metadata: Metadata = { title: 'Assinatura · Domu Sales', robots: { index: false } };

/**
 * Pagamento da assinatura (Pix ou cartão, pelo Asaas).
 * - Conta nova: vem da escolha do plano (?plano=).
 * - Pagamento atrasado ou pendente: paga a cobrança em aberto.
 * - Assinatura cancelada e vencida: assina de novo.
 */
export default async function AssinaturaPage({ searchParams }: { searchParams: Promise<{ plano?: string; cupom?: string; ciclo?: string }> }) {
  if (!billingEnabled()) redirect('/painel');
  const account = await currentAccount();
  if (!account) redirect('/entrar?next=/assinatura');

  const access = await billingAccess(account);
  const sub = access.sub;
  // Em dia e sem nada para pagar: o lugar de mexer na assinatura é Configurações.
  if (access.ok && !access.warn && (!sub || sub.status === 'ACTIVE')) redirect('/painel/configuracoes#plano');
  // Grátis sem prazo: não há o que pagar.
  if (sub?.status === 'FREE' && !sub.paid_until) redirect('/painel/configuracoes#plano');
  const freeUntil = access.ok && sub?.status === 'FREE' ? sub.paid_until : null;

  const db = supabaseAdmin();
  const { data: acc } = db ? await db.from('accounts').select('cpf_cnpj').eq('id', account.id).maybeSingle<{ cpf_cnpj: string | null }>() : { data: null };
  const sp = await searchParams;
  const jar = await cookies();
  const plan: Plan = sp.plano ? (parsePlan(sp.plano) as Plan) : ((sub?.plan as Plan | undefined) ?? account.plan);
  const hasOpenInvoice = Boolean(sub && sub.status !== 'CANCELED' && sub.current_payment_id);

  return (
    <Checkout
      firstName={account.name.trim().split(/\s+/)[0] || ''}
      initialPlan={plan}
      initialMethod={sub?.billing_type === 'CREDIT_CARD' ? 'CREDIT_CARD' : 'PIX'}
      initialDoc={acc?.cpf_cnpj ? formatCpfCnpj(acc.cpf_cnpj) : ''}
      initialCoupon={normalizeCode(sp.cupom || jar.get('ds_cupom')?.value || '')}
      mode={hasOpenInvoice && sub?.status === 'OVERDUE' ? 'overdue' : freeUntil ? 'free' : sub?.status === 'CANCELED' ? 'again' : 'new'}
      freeUntil={freeUntil}
      initialCycle={sub?.cycle === 'YEARLY' || sp.ciclo === 'anual' ? 'YEARLY' : 'MONTHLY'}
    />
  );
}
