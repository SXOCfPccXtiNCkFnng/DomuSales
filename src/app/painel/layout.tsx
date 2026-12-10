import type { Metadata } from 'next';
import Link from 'next/link';
import { redirect } from 'next/navigation';
import { cookies } from 'next/headers';
import Sidebar from '@/components/painel/Sidebar';
import { authEnabled, currentAccount } from '@/lib/auth/session';
import { SIDEBAR_COOKIE } from '@/lib/painel-ui';
import { isAdminEmail } from '@/lib/interno/guard';
import { billingAccess, GRACE_DAYS, addDays } from '@/lib/billing/access';

export const metadata: Metadata = { title: 'Painel · Domu Sales', robots: { index: false } };

const fmt = (iso: string) => new Date(`${iso}T12:00:00`).toLocaleDateString('pt-BR');

export default async function PainelLayout({ children }: { children: React.ReactNode }) {
  const demo = !authEnabled();
  const account = demo ? null : await currentAccount();
  // Cookie vencido ou sessão apagada: o middleware deixou passar, mas a sessão não vale mais.
  if (!demo && !account) redirect('/entrar?next=/painel');
  // Conta nova ainda sem plano: escolhe antes de ver o painel.
  if (!demo && account && !account.planChosen) redirect('/escolher-plano');
  // Cobrança ligada (Asaas): sem assinatura paga, vai para a tela de pagamento.
  const access = await billingAccess(account);
  if (!access.ok) redirect('/assinatura');

  const mini = (await cookies()).get(SIDEBAR_COOKIE)?.value === 'mini';
  const user = account ? { name: account.name, email: account.email, plan: account.plan } : { name: 'Demonstração', email: 'sem login real', plan: 'ESSENCIAL' as const };
  const paidUntil = access.sub?.paid_until ?? null;

  return (
    <div className="min-h-screen bg-[#F3F4F7]">
      <Sidebar user={user} demo={demo} initialMini={mini} admin={isAdminEmail(account?.email)} />
      <div className="transition-[padding] duration-200 ease-out motion-reduce:transition-none md:pl-64 md:peer-data-[mini=true]:pl-[76px]">
        {demo && <div className="border-b border-amber-200 bg-amber-50 px-4 py-2 text-center text-xs text-amber-800">Modo demonstração: números e produtos de exemplo.</div>}
        {access.warn === 'overdue' && (
          <div className="border-b border-red-200 bg-red-50 px-4 py-2.5 text-center text-sm text-red-800">
            O pagamento da sua assinatura está em aberto.{paidUntil && <> Pague até {fmt(addDays(paidUntil, GRACE_DAYS))} para não perder o acesso.</>}{' '}
            <Link href="/assinatura" className="font-semibold underline">
              Pagar agora
            </Link>
          </div>
        )}
        {access.warn === 'free_ending' && paidUntil && (
          <div className="border-b border-amber-200 bg-amber-50 px-4 py-2.5 text-center text-sm text-amber-900">
            Seus meses grátis acabam em {fmt(paidUntil)}. Deixe a assinatura pronta para continuar sem parar.{' '}
            <Link href="/assinatura" className="font-semibold underline">
              Assinar
            </Link>
          </div>
        )}
        {access.warn === 'canceled' && paidUntil && (
          <div className="border-b border-amber-200 bg-amber-50 px-4 py-2.5 text-center text-sm text-amber-900">
            Assinatura cancelada: você usa até {fmt(paidUntil)}.{' '}
            <Link href="/assinatura" className="font-semibold underline">
              Assinar de novo
            </Link>
          </div>
        )}
        <main className="px-4 py-6 sm:px-6 lg:px-8 lg:py-8 2xl:px-10">{children}</main>
      </div>
    </div>
  );
}
