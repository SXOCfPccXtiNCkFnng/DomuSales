import { ChannelIcon } from '@/components/brand';
import { PageHeader } from '@/components/painel/ui';
import { DataNotice, TD, TH } from '@/components/interno/ui';
import { CHANNELS, CHANNEL_IDS, type Channel } from '@/lib/channels';
import { requireAdmin } from '@/lib/interno/guard';
import { brl, getChannels, int } from '@/lib/interno/queries';

const DAYS = 30;

export default async function InternoProgramas() {
  const { db } = await requireAdmin();
  const res = await getChannels(db, DAYS);
  const byId = new Map(res.rows.map((r) => [r.channel, r]));

  // Todos os programas da lista, mais algum que exista no banco e saiu da lista.
  const ids = [...CHANNEL_IDS, ...res.rows.map((r) => r.channel).filter((c) => !CHANNEL_IDS.includes(c as Channel))];
  const rows = ids
    .map((id) => {
      const def = CHANNELS.find((c) => c.id === id);
      const r = byId.get(id);
      return {
        id,
        known: Boolean(def),
        label: def?.label ?? id,
        featured: Boolean(def && 'featured' in def && def.featured),
        sync: def?.sync ?? 'link',
        products: r?.products ?? 0,
        accounts: r?.accounts ?? 0,
        programsOn: r?.programsOn ?? 0,
        tags: r?.tags ?? 0,
        clicks: r?.clicks ?? 0,
        sales: r?.sales ?? 0,
        amount: r?.amount ?? 0,
      };
    })
    .sort((a, b) => b.accounts - a.accounts || b.products - a.products || b.clicks - a.clicks || Number(b.featured) - Number(a.featured));
  const totalAccounts = await db.from('accounts').select('*', { count: 'exact', head: true });
  const base = totalAccounts.count ?? 0;

  return (
    <>
      <PageHeader title="Programas" subtitle="Onde está o uso de cada programa. Ajuda a escolher a próxima integração (a de mais contas vem primeiro)." />
      <DataNotice missing={res.missing} error={res.error} />
      <div className="panel overflow-x-auto">
        <table className="w-full text-sm">
          <thead className="border-b border-slate-100">
            <tr>
              <th className={TH}>Programa</th>
              <th className={`${TH} text-right`}>Contas com produto</th>
              <th className={`${TH} text-right`}>Produtos</th>
              <th className={`${TH} text-right`}>Ligaram o programa</th>
              <th className={`${TH} text-right`}>Com tag de afiliado</th>
              <th className={`${TH} text-right`}>Cliques {DAYS} dias</th>
              <th className={`${TH} text-right`}>Vendas {DAYS} dias</th>
              <th className={TH}>Integração</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {rows.map((r) => (
              <tr key={r.id} className={r.accounts + r.products + r.programsOn + r.clicks + r.sales === 0 ? 'text-slate-400' : ''}>
                <td className={TD}>
                  <div className="flex items-center gap-3">
                    {r.known ? <ChannelIcon channel={r.id as Channel} size={26} /> : <span className="h-[26px] w-[26px] rounded-md bg-slate-200" aria-hidden />}
                    <span className="font-semibold text-domu-navy">{r.label}</span>
                    {r.featured && <span className="rounded-md bg-slate-100 px-1.5 py-0.5 text-[11px] font-semibold text-slate-600">Na página inicial</span>}
                  </div>
                </td>
                <td className={`${TD} text-right tabular-nums`}>
                  {int(r.accounts)}
                  {base > 0 && r.accounts > 0 && <span className="ml-1 text-xs text-slate-400">{Math.round((r.accounts / base) * 100)}%</span>}
                </td>
                <td className={`${TD} text-right tabular-nums`}>{int(r.products)}</td>
                <td className={`${TD} text-right tabular-nums`}>{int(r.programsOn)}</td>
                <td className={`${TD} text-right tabular-nums`}>{int(r.tags)}</td>
                <td className={`${TD} text-right tabular-nums`}>{int(r.clicks)}</td>
                <td className={`${TD} text-right tabular-nums`}>
                  {int(r.sales)}
                  {r.amount > 0 && <p className="text-xs text-slate-400">{brl(r.amount)}</p>}
                </td>
                <td className={`${TD} text-xs`}>
                  {r.id === 'ESTOQUE_PROPRIO' || r.id === 'PRESENCIAL' ? 'Não precisa' : r.sync === 'api' ? 'API prevista, ainda não feita' : 'Só link colado'}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <p className="mt-3 text-xs text-slate-500">
        &quot;Ligaram o programa&quot; é quem ativou o programa na tela Programas do painel. Vendas de parceiros ainda não chegam sozinhas: só as lançadas à mão.
      </p>
    </>
  );
}
