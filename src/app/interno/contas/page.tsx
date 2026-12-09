import { PageHeader } from '@/components/painel/ui';
import { ActionButton, PlanSelect } from '@/components/interno/ActionButton';
import { DataNotice, Empty, FilterLinks, SearchForm, TD, TH } from '@/components/interno/ui';
import { endSessionsAction, setBillingExemptAction, setPlanAction, unlockAccountAction } from '@/lib/interno/actions';
import { billingEnabled } from '@/lib/billing/asaas';
import { requireAdmin } from '@/lib/interno/guard';
import { cleanSearch, fmtAgo, fmtDate, getAccounts, int, type AccountRow } from '@/lib/interno/queries';

const FILTERS: {
  id: string;
  label: string;
  test: (a: AccountRow) => boolean;
}[] = [
  { id: 'todas', label: 'Todas', test: () => true },
  { id: 'sem-loja', label: 'Sem loja', test: (a) => a.stores === 0 },
  {
    id: 'fora-do-ar',
    label: 'Loja fora do ar',
    test: (a) => a.stores > 0 && a.publishedStores === 0,
  },
  { id: 'pro', label: 'Pro', test: (a) => a.plan === 'PRO' },
  {
    id: 'travadas',
    label: 'Travadas',
    test: (a) => Boolean(a.lockedUntil && new Date(a.lockedUntil) > new Date()),
  },
];

export default async function InternoContas({ searchParams }: { searchParams: Promise<{ q?: string; f?: string }> }) {
  const { db, account: me } = await requireAdmin();
  const sp = await searchParams;
  const q = cleanSearch(sp.q);
  const f = FILTERS.find((x) => x.id === sp.f) ?? FILTERS[0];
  const res = await getAccounts(db, q, 2000);
  const rows = res.rows.filter(f.test);
  const billing = billingEnabled();
  const exempt = new Set<string>();
  if (billing) {
    const { data } = await db.from('accounts').select('id').eq('billing_exempt', true);
    for (const r of data ?? []) exempt.add(r.id as string);
  }
  const href = (id: string) => `/interno/contas?${new URLSearchParams({ ...(q ? { q } : {}), ...(id !== 'todas' ? { f: id } : {}) })}`;

  return (
    <>
      <PageHeader title="Contas" subtitle="Quem se cadastrou, o que já montou e quando entrou pela última vez." />
      <DataNotice missing={res.missing} error={res.error} />
      <div className="mb-4 flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
        <FilterLinks
          active={f.id}
          items={FILTERS.map((x) => ({
            id: x.id,
            label: x.label,
            href: href(x.id),
            count: res.rows.filter(x.test).length,
          }))}
        />
        <SearchForm action="/interno/contas" q={q} placeholder="Buscar por nome ou e-mail" hidden={f.id !== 'todas' ? { f: f.id } : undefined} />
      </div>

      <div className="panel overflow-x-auto">
        {rows.length === 0 ? (
          <Empty>{q || f.id !== 'todas' ? 'Nenhuma conta com esse filtro.' : 'Ninguém se cadastrou ainda.'}</Empty>
        ) : (
          <table className="w-full text-sm">
            <thead className="border-b border-slate-100">
              <tr>
                <th className={TH}>Conta</th>
                <th className={TH}>Plano</th>
                <th className={`${TH} text-right`}>Lojas no ar</th>
                <th className={`${TH} text-right`}>Produtos</th>
                <th className={`${TH} text-right`}>Cliques 30 dias</th>
                <th className={`${TH} text-right`}>Vendas 30 dias</th>
                <th className={TH}>Cadastro</th>
                <th className={TH}>Último acesso</th>
                <th className={TH}>
                  <span className="sr-only">Ações</span>
                </th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {rows.map((a) => {
                const locked = Boolean(a.lockedUntil && new Date(a.lockedUntil) > new Date());
                return (
                  <tr key={a.id} className="hover:bg-slate-50/60">
                    <td className={TD}>
                      <p className="font-semibold text-domu-navy">
                        {a.name}
                        {a.id === me.id && <span className="ml-1.5 text-xs font-normal text-slate-400">(você)</span>}
                      </p>
                      <p className="text-xs text-slate-500">{a.email}</p>
                      {a.phone && <p className="text-xs text-slate-500">{a.phone}</p>}
                      {locked && (
                        <span className="mt-1 inline-block rounded-md bg-red-50 px-1.5 py-0.5 text-[11px] font-semibold text-red-700">
                          Travada até {fmtDate(a.lockedUntil, true)}
                        </span>
                      )}
                    </td>
                    <td className={TD}>
                      <PlanSelect value={a.plan} onChange={setPlanAction.bind(null, a.id)} />
                    </td>
                    <td className={`${TD} text-right tabular-nums`}>
                      {int(a.publishedStores)} <span className="text-slate-400">/ {int(a.stores)}</span>
                    </td>
                    <td className={`${TD} text-right tabular-nums`}>
                      {int(a.products)}
                      {a.ownProducts > 0 && <p className="text-xs text-slate-400">{int(a.ownProducts)} próprios</p>}
                    </td>
                    <td className={`${TD} text-right tabular-nums`}>{int(a.clicks30)}</td>
                    <td className={`${TD} text-right tabular-nums`}>{int(a.sales30)}</td>
                    <td className={`${TD} text-slate-600`}>{fmtDate(a.createdAt)}</td>
                    <td className={`${TD} text-slate-600`}>
                      {fmtAgo(a.lastLoginAt)}
                      <p className="text-xs text-slate-400">{a.sessions === 1 ? '1 aparelho conectado' : `${int(a.sessions)} aparelhos conectados`}</p>
                    </td>
                    <td className={TD}>
                      <div className="flex flex-wrap gap-2">
                        {locked && <ActionButton action={unlockAccountAction.bind(null, a.id)} label="Liberar" />}
                        {billing && (
                          <ActionButton
                            action={setBillingExemptAction.bind(null, a.id, !exempt.has(a.id))}
                            label={exempt.has(a.id) ? 'Voltar a cobrar' : 'Isentar'}
                            confirm={exempt.has(a.id) ? `${a.name} vai precisar assinar para usar o painel. Continuar?` : `Liberar o painel para ${a.name} sem pagar?`}
                          />
                        )}
                        {a.sessions > 0 && (
                          <ActionButton
                            action={endSessionsAction.bind(null, a.id)}
                            label="Desconectar"
                            confirm={a.id === me.id ? 'Desconectar seus outros aparelhos? Este continua conectado.' : `Desconectar todos os aparelhos de ${a.name}?`}
                          />
                        )}
                      </div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        )}
      </div>
      {res.rows.length >= 2000 && <p className="mt-3 text-xs text-slate-500">Mostrando as 2.000 contas mais recentes. Use a busca para achar as outras.</p>}
    </>
  );
}
