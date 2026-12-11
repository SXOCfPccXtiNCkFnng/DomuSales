import { planById } from '@/lib/plans';
import { ExternalLink } from 'lucide-react';
import { PageHeader } from '@/components/painel/ui';
import { ActionButton } from '@/components/interno/ActionButton';
import { DataNotice, Empty, FilterLinks, SearchForm, TD, TH } from '@/components/interno/ui';
import { setStorePublishedAdminAction } from '@/lib/interno/actions';
import { requireAdmin } from '@/lib/interno/guard';
import { cleanSearch, fmtDate, getStores, int, type StoreRow } from '@/lib/interno/queries';

const FILTERS: { id: string; label: string; test: (s: StoreRow) => boolean }[] = [
  { id: 'todas', label: 'Todas', test: () => true },
  { id: 'no-ar', label: 'No ar', test: (s) => s.published },
  { id: 'fora-do-ar', label: 'Fora do ar', test: (s) => !s.published },
  { id: 'sem-produto', label: 'Sem produto', test: (s) => s.products === 0 },
  {
    id: 'proprios',
    label: 'Com produto próprio',
    test: (s) => s.ownProducts > 0,
  },
];

const SORTS: Record<string, { label: string; fn: (a: StoreRow, b: StoreRow) => number }> = {
  recentes: { label: 'Mais recentes', fn: () => 0 },
  visitas: { label: 'Mais visitadas', fn: (a, b) => b.visits30 - a.visits30 },
  cliques: { label: 'Mais cliques', fn: (a, b) => b.clicks30 - a.clicks30 },
};

export default async function InternoLojas({ searchParams }: { searchParams: Promise<{ q?: string; f?: string; o?: string }> }) {
  const { db } = await requireAdmin();
  const sp = await searchParams;
  const q = cleanSearch(sp.q);
  const f = FILTERS.find((x) => x.id === sp.f) ?? FILTERS[0];
  const o = sp.o && SORTS[sp.o] ? sp.o : 'recentes';
  const res = await getStores(db, q, 2000);
  const rows = res.rows.filter(f.test).sort(SORTS[o].fn);
  const href = (patch: { f?: string; o?: string }) => {
    const next = { f: f.id, o, ...patch };
    return `/interno/lojas?${new URLSearchParams({
      ...(q ? { q } : {}),
      ...(next.f !== 'todas' ? { f: next.f } : {}),
      ...(next.o !== 'recentes' ? { o: next.o } : {}),
    })}`;
  };

  return (
    <>
      <PageHeader title="Lojas" subtitle="Todas as lojas criadas. Tire do ar a que ferir os termos de uso." />
      <DataNotice missing={res.missing} error={res.error} />
      <div className="mb-4 flex flex-col gap-3 xl:flex-row xl:items-center xl:justify-between">
        <div className="flex flex-wrap gap-3">
          <FilterLinks
            active={f.id}
            items={FILTERS.map((x) => ({
              id: x.id,
              label: x.label,
              href: href({ f: x.id }),
              count: res.rows.filter(x.test).length,
            }))}
          />
          <FilterLinks
            active={o}
            items={Object.entries(SORTS).map(([id, s]) => ({
              id,
              label: s.label,
              href: href({ o: id }),
            }))}
          />
        </div>
        <SearchForm
          action="/interno/lojas"
          q={q}
          placeholder="Buscar por loja, endereço ou e-mail"
          hidden={{
            ...(f.id !== 'todas' ? { f: f.id } : {}),
            ...(o !== 'recentes' ? { o } : {}),
          }}
        />
      </div>

      <div className="panel overflow-x-auto">
        {rows.length === 0 ? (
          <Empty>{q || f.id !== 'todas' ? 'Nenhuma loja com esse filtro.' : 'Nenhuma loja criada ainda.'}</Empty>
        ) : (
          <table className="w-full text-sm">
            <thead className="border-b border-slate-100">
              <tr>
                <th className={TH}>Loja</th>
                <th className={TH}>Dona</th>
                <th className={`${TH} text-right`}>Produtos</th>
                <th className={`${TH} text-right`}>Visitas 7 / 30 dias</th>
                <th className={`${TH} text-right`}>Cliques 7 / 30 dias</th>
                <th className={TH}>Criada</th>
                <th className={TH}>Situação</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {rows.map((s) => (
                <tr key={s.id} className="hover:bg-slate-50/60">
                  <td className={TD}>
                    <div className="flex items-center gap-3">
                      <span className="h-8 w-8 shrink-0 rounded-md" style={{ background: s.color }} aria-hidden />
                      <div>
                        <a href={`/${s.slug}`} target="_blank" rel="noreferrer" className="inline-flex items-center gap-1 font-semibold text-domu-navy hover:text-domu-blue">
                          {s.name}
                          <ExternalLink className="h-3.5 w-3.5 text-slate-400" aria-hidden />
                          <span className="sr-only">(abre em outra aba)</span>
                        </a>
                        <p className="text-xs text-slate-500">/{s.slug}</p>
                      </div>
                    </div>
                  </td>
                  <td className={TD}>
                    <p className="text-domu-navy">{s.ownerName}</p>
                    <p className="text-xs text-slate-500">
                      {s.ownerEmail} · {planById(s.ownerPlan).name}
                    </p>
                  </td>
                  <td className={`${TD} text-right tabular-nums`}>
                    {int(s.products)}
                    {s.ownProducts > 0 && <p className="text-xs text-slate-400">{int(s.ownProducts)} próprios</p>}
                  </td>
                  <td className={`${TD} text-right tabular-nums`}>
                    {int(s.visits7)} <span className="text-slate-400">/ {int(s.visits30)}</span>
                  </td>
                  <td className={`${TD} text-right tabular-nums`}>
                    {int(s.clicks7)} <span className="text-slate-400">/ {int(s.clicks30)}</span>
                  </td>
                  <td className={`${TD} text-slate-600`}>{fmtDate(s.createdAt)}</td>
                  <td className={TD}>
                    <div className="flex flex-wrap items-start gap-2">
                      <span className={`mt-1.5 rounded-md px-2 py-0.5 text-[11px] font-semibold ${s.published ? 'bg-emerald-50 text-emerald-700' : 'bg-slate-100 text-slate-600'}`}>
                        {s.published ? 'No ar' : 'Fora do ar'}
                      </span>
                      {s.published ? (
                        <ActionButton
                          action={setStorePublishedAdminAction.bind(null, s.id, false)}
                          label="Tirar do ar"
                          tone="danger"
                          confirm={`Tirar ${s.name} do ar? Quem abrir o link vai ver que a loja está fora do ar.`}
                        />
                      ) : (
                        <ActionButton action={setStorePublishedAdminAction.bind(null, s.id, true)} label="Colocar no ar" confirm={`Colocar ${s.name} no ar de novo?`} />
                      )}
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>
    </>
  );
}
