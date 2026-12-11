import Link from 'next/link';
import { PageHeader, PanelTitle } from '@/components/painel/ui';
import DailyBars from '@/components/interno/DailyBars';
import { DataNotice, Empty, Stat } from '@/components/interno/ui';
import { requireAdmin } from '@/lib/interno/guard';
import { brl, countOf, fmtAgo, getAccounts, getDaily, getStores, int } from '@/lib/interno/queries';
import { PLANS } from '@/lib/plans';

const DAYS = 30;

export default async function InternoOverview() {
  const { db } = await requireAdmin();
  const now = new Date().toISOString();
  const since7 = new Date(Date.now() - 7 * 864e5).toISOString();
  const head = { count: 'exact' as const, head: true };

  const [accounts, new7, pro, inicial, stores, published, products, own, locked, daily, accList, storeList] = await Promise.all([
    countOf(db.from('accounts').select('*', head)),
    countOf(db.from('accounts').select('*', head).gte('created_at', since7)),
    countOf(db.from('accounts').select('*', head).eq('plan', 'PRO')),
    countOf(db.from('accounts').select('*', head).eq('plan', 'INICIAL')),
    countOf(db.from('stores').select('*', head)),
    countOf(db.from('stores').select('*', head).eq('published', true)),
    countOf(db.from('products').select('*', head)),
    countOf(db.from('products').select('*', head).eq('channel', 'ESTOQUE_PROPRIO')),
    countOf(db.from('accounts').select('*', head).gt('locked_until', now)),
    getDaily(db, DAYS),
    getAccounts(db, '', 2000),
    getStores(db, '', 2000),
  ]);

  const essencial = accounts - pro - inicial;
  const priceOf = (id: string) => PLANS.find((p) => p.id === id)?.price ?? 0;
  const expected = inicial * priceOf('INICIAL') + essencial * priceOf('ESSENCIAL') + pro * priceOf('PRO');
  const last7 = daily.rows.slice(-7);
  const sum = (rows: typeof daily.rows, k: 'visits' | 'clicks' | 'sales' | 'amount' | 'signups') => rows.reduce((s, r) => s + r[k], 0);

  // Funil de ativação: de quem se cadastrou, quantos chegaram em cada etapa.
  const a = accList.rows;
  const funnel = [
    { label: 'Fizeram o cadastro', n: a.length },
    { label: 'Criaram uma loja', n: a.filter((x) => x.stores > 0).length },
    {
      label: 'Têm loja no ar',
      n: a.filter((x) => x.publishedStores > 0).length,
    },
    {
      label: 'Receberam clique (30 dias)',
      n: a.filter((x) => x.clicks30 > 0).length,
    },
    {
      label: 'Lançaram venda (30 dias)',
      n: a.filter((x) => x.sales30 > 0).length,
    },
  ];
  const top = [...storeList.rows].sort((x, y) => y.visits7 - x.visits7 || y.clicks7 - x.clicks7).slice(0, 6);
  const recent = a.slice(0, 6);
  const missing = daily.missing || accList.missing || storeList.missing;
  const error = daily.error || accList.error || storeList.error;

  return (
    <>
      <PageHeader title="Visão geral" subtitle="A operação inteira da Domu Sales, de todas as contas." />
      <DataNotice missing={missing} error={error} />

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <Stat label="Contas" value={int(accounts)} hint={`${int(new7)} nos últimos 7 dias · ${int(inicial)} Inicial, ${int(essencial)} Essencial, ${int(pro)} Pro`} />
        <Stat label="Lojas no ar" value={int(published)} hint={`de ${int(stores)} criadas`} />
        <Stat label="Produtos" value={int(products)} hint={`${int(own)} próprios, ${int(products - own)} de lojas parceiras`} />
        <Stat label="Receita prevista por mês" value={brl(expected)} hint="Se todas as contas pagassem. A cobrança ainda não existe." />
      </div>

      <div className="mt-4 grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <Stat label="Visitas nas lojas (7 dias)" value={int(sum(last7, 'visits'))} />
        <Stat label="Cliques nos produtos (7 dias)" value={int(sum(last7, 'clicks'))} />
        <Stat label="Vendas lançadas (30 dias)" value={int(sum(daily.rows, 'sales'))} hint={`${brl(sum(daily.rows, 'amount'))} no total`} />
        <Stat label="Contas travadas agora" value={int(locked)} hint="Por erros de senha. Libere em Contas." />
      </div>

      {daily.rows.length > 0 && (
        <div className="mt-4 grid gap-4 lg:grid-cols-3">
          <DailyBars title="Cadastros" data={daily.rows.map((r) => ({ day: r.day, value: r.signups }))} />
          <DailyBars title="Visitas nas lojas" data={daily.rows.map((r) => ({ day: r.day, value: r.visits }))} />
          <DailyBars title="Cliques nos produtos" data={daily.rows.map((r) => ({ day: r.day, value: r.clicks }))} />
        </div>
      )}

      <div className="mt-4 grid gap-4 xl:grid-cols-[minmax(0,1fr)_minmax(0,1fr)]">
        <section className="panel p-5">
          <PanelTitle title="Funil de ativação" hint="De quem se cadastrou, quantos chegaram em cada etapa." />
          <ol className="mt-5 grid gap-3">
            {funnel.map((f) => {
              const pct = funnel[0].n ? Math.round((f.n / funnel[0].n) * 100) : 0;
              return (
                <li key={f.label}>
                  <div className="flex items-baseline justify-between gap-3 text-sm">
                    <span className="text-slate-600">{f.label}</span>
                    <span className="tabular-nums text-domu-navy">
                      <strong className="font-semibold">{int(f.n)}</strong> <span className="text-xs text-slate-400">{pct}%</span>
                    </span>
                  </div>
                  <div className="mt-1.5 h-2 rounded-sm bg-slate-100">
                    <div className="h-2 rounded-sm bg-domu-blue" style={{ width: `${pct}%` }} />
                  </div>
                </li>
              );
            })}
          </ol>
        </section>

        <section className="panel p-5">
          <PanelTitle
            title="Lojas mais visitadas"
            hint="Últimos 7 dias."
            action={
              <Link href="/interno/lojas" className="text-sm font-semibold text-domu-blue hover:underline">
                Ver todas
              </Link>
            }
          />
          {top.length === 0 ? (
            <Empty>Nenhuma loja criada ainda.</Empty>
          ) : (
            <ul className="mt-4 divide-y divide-slate-100">
              {top.map((s) => (
                <li key={s.id} className="flex items-center gap-3 py-2.5">
                  <span className="h-8 w-8 shrink-0 rounded-md" style={{ background: s.color }} aria-hidden />
                  <div className="min-w-0 flex-1">
                    <a href={`/${s.slug}`} target="_blank" rel="noreferrer" className="block truncate text-sm font-semibold text-domu-navy hover:text-domu-blue">
                      {s.name}
                    </a>
                    <p className="truncate text-xs text-slate-500">
                      /{s.slug} · {s.ownerName}
                      {!s.published && ' · fora do ar'}
                    </p>
                  </div>
                  <div className="text-right text-xs tabular-nums text-slate-500">
                    <p>
                      <strong className="font-semibold text-domu-navy">{int(s.visits7)}</strong> visitas
                    </p>
                    <p>{int(s.clicks7)} cliques</p>
                  </div>
                </li>
              ))}
            </ul>
          )}
        </section>
      </div>

      <section className="panel mt-4 p-5">
        <PanelTitle
          title="Últimos cadastros"
          action={
            <Link href="/interno/contas" className="text-sm font-semibold text-domu-blue hover:underline">
              Ver todas
            </Link>
          }
        />
        {recent.length === 0 ? (
          <Empty>Ninguém se cadastrou ainda.</Empty>
        ) : (
          <ul className="mt-4 grid gap-x-8 divide-y divide-slate-100 md:grid-cols-2 md:divide-y-0">
            {recent.map((r) => (
              <li key={r.id} className="flex items-center justify-between gap-3 py-2.5 md:border-b md:border-slate-100">
                <div className="min-w-0">
                  <p className="truncate text-sm font-semibold text-domu-navy">{r.name}</p>
                  <p className="truncate text-xs text-slate-500">{r.email}</p>
                </div>
                <div className="shrink-0 text-right text-xs text-slate-500">
                  <p>{fmtAgo(r.createdAt)}</p>
                  <p>{r.stores ? `${r.stores} ${r.stores === 1 ? 'loja' : 'lojas'}` : 'sem loja'}</p>
                </div>
              </li>
            ))}
          </ul>
        )}
      </section>
    </>
  );
}
