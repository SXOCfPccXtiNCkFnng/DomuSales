import type { Metadata } from 'next';
import { redirect } from 'next/navigation';
import { cookies } from 'next/headers';
import Sidebar from '@/components/painel/Sidebar';
import { authEnabled, currentAccount } from '@/lib/auth/session';
import { SIDEBAR_COOKIE } from '@/lib/painel-ui';
import { isAdminEmail } from '@/lib/interno/guard';

export const metadata: Metadata = { title: 'Painel · Domu Sales', robots: { index: false } };

export default async function PainelLayout({ children }: { children: React.ReactNode }) {
  const demo = !authEnabled();
  const account = demo ? null : await currentAccount();
  // Cookie vencido ou sessão apagada: o middleware deixou passar, mas a sessão não vale mais.
  if (!demo && !account) redirect('/entrar?next=/painel');
  // Conta nova ainda sem plano: escolhe antes de ver o painel.
  if (!demo && account && !account.planChosen) redirect('/escolher-plano');

  const mini = (await cookies()).get(SIDEBAR_COOKIE)?.value === 'mini';
  const user = account ? { name: account.name, email: account.email, plan: account.plan } : { name: 'Demonstração', email: 'sem login real', plan: 'ESSENCIAL' as const };

  return (
    <div className="min-h-screen bg-[#F3F4F7]">
      <Sidebar user={user} demo={demo} initialMini={mini} admin={isAdminEmail(account?.email)} />
      <div className="transition-[padding] duration-200 ease-out motion-reduce:transition-none md:pl-64 md:peer-data-[mini=true]:pl-[76px]">
        {demo && (
          <div className="border-b border-amber-200 bg-amber-50 px-4 py-2 text-center text-xs text-amber-800">Modo demonstração: números e produtos de exemplo.</div>
        )}
        <main className="px-4 py-6 sm:px-6 lg:px-8 lg:py-8 2xl:px-10">{children}</main>
      </div>
    </div>
  );
}
