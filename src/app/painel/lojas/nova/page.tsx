import type { Metadata } from 'next';
import Link from 'next/link';
import StoreWizard from '@/components/painel/StoreWizard';
import { PageHeader } from '@/components/painel/ui';
import { authEnabled, currentAccount } from '@/lib/auth/session';
import { planById, PLANS, storesLabel } from '@/lib/plans';
import { supabaseAdmin } from '@/lib/supabase';
import { getSavedProducts } from '@/lib/store/queries';
import { getPrograms } from '@/lib/painel/queries';
import { ChannelIcon } from '@/components/brand';

export const metadata: Metadata = { title: 'Criar loja · Domu Sales', robots: { index: false } };

export default async function NovaLojaPage({ searchParams }: { searchParams: Promise<{ link?: string; salvos?: string; seguir?: string }> }) {
  const { link = '', salvos, seguir } = await searchParams;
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
              {plan.id !== 'PRO'
                ? `${(() => {
                    const up = PLANS.find((p) => p.stores > plan.stores)!;
                    return Number.isFinite(up.stores) ? `No ${up.name} você tem até ${storesLabel(up.stores)}` : `No ${up.name} as lojas não têm limite`;
                  })()}, por exemplo uma só de beleza e outra de casa. Enquanto isso, dá para editar as lojas que você já tem.`
                : 'Para abrir outra, exclua uma das lojas que você não usa mais.'}
            </p>
            <div className="mt-5 flex flex-wrap gap-2">
              <Link href="/painel/lojas" className="btn-dark">
                Ver minhas lojas
              </Link>
              {plan.id !== 'PRO' && (
                <Link href="/painel/configuracoes#plano" className="btn-ghost">
                  Ver os planos
                </Link>
              )}
            </div>
          </section>
        </>
      );
    }
  }
  // Nenhum programa conectado: avisa antes, para a comissão ser da pessoa desde o primeiro clique.
  // "Seguir mesmo assim" volta aqui com ?seguir=1 (e mantém o link e os salvos que vieram no endereço).
  if (account && seguir !== '1') {
    const programs = await getPrograms(account);
    const linked = Object.keys(programs.tags).length > 0 || Object.values(programs.connections).some((c) => c.status === 'CONNECTED');
    if (!linked) {
      const next = new URLSearchParams({ seguir: '1' });
      if (prefillLink) next.set('link', prefillLink);
      if (salvos) next.set('salvos', salvos);
      return (
        <>
          <PageHeader title="Criar loja" subtitle="Antes de começar, um passo rápido." />
          <section className="panel max-w-2xl p-6">
            <div className="flex items-center gap-2">
              <ChannelIcon channel="SHOPEE" size={36} />
              <ChannelIcon channel="MERCADO_LIVRE" size={36} />
              <ChannelIcon channel="AMAZON" size={36} />
            </div>
            <p className="mt-4 font-display text-lg font-bold text-domu-navy">Conecte a Shopee ou o Mercado Livre antes</p>
            <p className="mt-1 text-sm leading-relaxed text-slate-500">
              Assim a comissão é sua desde o primeiro clique: os produtos já entram na loja com o seu ID de afiliado. Leva poucos minutos e cada programa tem um guia passo a passo.
            </p>
            <p className="mt-2 text-sm leading-relaxed text-slate-500">Vai vender só produtos seus, que você tem em mãos? Pode seguir direto.</p>
            <div className="mt-5 flex flex-wrap gap-2">
              <Link href="/painel/programas" className="btn-dark">
                Conectar programas
              </Link>
              <Link href={`/painel/lojas/nova?${next.toString()}`} className="btn-ghost">
                Seguir mesmo assim
              </Link>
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
