import type { Metadata } from 'next';
import Link from 'next/link';
import StoreWizard from '@/components/painel/StoreWizard';
import { PageHeader } from '@/components/painel/ui';
import { authEnabled, currentAccount } from '@/lib/auth/session';
import { planById, storesLabel } from '@/lib/plans';
import { supabaseAdmin } from '@/lib/supabase';
import { getSavedProducts } from '@/lib/store/queries';

export const metadata: Metadata = { title: 'Criar loja · Domu Sales', robots: { index: false } };

export default async function NovaLojaPage({ searchParams }: { searchParams: Promise<{ link?: string; salvos?: string }> }) {
  const { link = '', salvos } = await searchParams;
  const prefillLink = /^https?:\/\//i.test(link) ? link.slice(0, 2000) : '';
  if (!authEnabled()) return <StoreWizard demo prefillLink={prefillLink} />;

  // Avisa antes de preencher tudo quando o plano já chegou no limite de lojas.
  const account = await currentAccount();
  const db = supabaseAdmin();
  if (account && db) {
    const plan = planById(account.plan);
    const { count } = await db.from('stores').select('id', { count: 'exact', head: true }).eq('account_id', account.id);
    if ((count ?? 0) >= plan.stores) {
      return (
        <>
          <PageHeader title="Criar loja" subtitle={`O plano ${plan.name} libera ${storesLabel(plan.stores)}.`} />
          <section className="panel max-w-2xl p-6">
            <p className="font-display text-lg font-bold text-domu-navy">Você já usa {storesLabel(count ?? 0)} do seu plano</p>
            <p className="mt-1 text-sm leading-relaxed text-slate-500">
              {plan.id === 'ESSENCIAL'
                ? 'No Pro você tem até 3 lojas, por exemplo uma só de beleza e outra de casa. Enquanto isso, dá para editar a loja que você já tem.'
                : 'Para abrir outra, exclua uma das lojas que você não usa mais.'}
            </p>
            <div className="mt-5 flex flex-wrap gap-2">
              <Link href="/painel/lojas" className="btn-dark">
                Ver minhas lojas
              </Link>
              {plan.id === 'ESSENCIAL' && (
                <Link href="/painel/configuracoes#plano" className="btn-ghost">
                  Conhecer o Pro
                </Link>
              )}
            </div>
          </section>
        </>
      );
    }
  }
  // Salvos em Meus produtos: com ?salvos=1 já entram todos (ou ?salvos=<id>, só aquele); sem, ficam na aba para escolher.
  const saved = account ? await getSavedProducts(account.id) : [];
  return <StoreWizard demo={false} prefillLink={prefillLink} saved={saved} pickSaved={salvos ?? ''} />;
}
