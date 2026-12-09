'use client';

import { useMemo, useState, useTransition } from 'react';
import { useRouter } from 'next/navigation';
import { Plus, Trash2 } from 'lucide-react';
import { ChannelIcon, ProductThumb } from '@/components/brand';
import { Delta, PageHeader, PanelTitle, Segmented } from '@/components/painel/ui';
import { CHANNEL_LABELS, type Channel } from '@/lib/channels';
import { brl } from '@/lib/demo';
import { activeChannels, change, formatMetric, hydrate, isOwnChannel, metricOf, periodDays, sumDays, type Period, type SerialDay } from '@/lib/metrics';
import { addSaleAction, deleteSaleAction } from '@/lib/painel/actions';
import type { SaleItem } from '@/lib/painel/queries';
import { parsePrice } from '@/lib/store/rules';

const PERIODS: { value: Period; label: string }[] = [
  { value: 7, label: '7 dias' },
  { value: 30, label: '30 dias' },
  { value: 90, label: '90 dias' },
];

const KINDS: { value: 'PRESENCIAL' | 'ESTOQUE_PROPRIO'; label: string }[] = [
  { value: 'PRESENCIAL', label: 'Pessoalmente' },
  { value: 'ESTOQUE_PROPRIO', label: 'Pedido no WhatsApp da loja' },
];

const field = 'h-11 rounded-md bg-slate-50 px-3 text-sm font-normal outline-none ring-1 ring-slate-200 focus:bg-white focus:ring-2 focus:ring-domu-blue';

export default function SalesView({ history: serial, recent, demo }: { history: SerialDay[]; recent: SaleItem[]; demo: boolean }) {
  const router = useRouter();
  const history = useMemo(() => hydrate(serial), [serial]);
  const channels = useMemo(() => activeChannels(history), [history]);
  const [period, setPeriod] = useState<Period>(30);
  const [filter, setFilter] = useState<Channel | 'ALL'>('ALL');
  // Na demonstração, as vendas lançadas ficam só nesta tela.
  const [local, setLocal] = useState<SaleItem[]>([]);
  const [removed, setRemoved] = useState<Set<string>>(new Set());
  const [item, setItem] = useState('');
  const [value, setValue] = useState('');
  const [kind, setKind] = useState<'PRESENCIAL' | 'ESTOQUE_PROPRIO'>('PRESENCIAL');
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const [pending, start] = useTransition();

  const { now, before, rows } = useMemo(() => {
    const { current, previous } = periodDays(period, history);
    const rows = channels.map((c) => ({ channel: c, t: sumDays(current, c) })).sort((a, b) => b.t.revenue - a.t.revenue);
    return { now: sumDays(current, 'ALL'), before: sumDays(previous, 'ALL'), rows };
  }, [period, history, channels]);
  const totalRevenue = rows.reduce((s, r) => s + r.t.revenue, 0);
  const list = [...local, ...recent].filter((r) => !removed.has(r.id) && (filter === 'ALL' || r.channel === filter));
  const listChannels = Array.from(new Set([...channels, ...recent.map((r) => r.channel), ...local.map((r) => r.channel)]));

  const add = (e: React.FormEvent) => {
    e.preventDefault();
    const v = parsePrice(value);
    if (item.trim().length < 2) return setError('Diga o que foi vendido.');
    if (v === null) return setError('Informe o valor da venda.');
    setError(null);
    start(async () => {
      const res = await addSaleAction({ title: item.trim(), value, kind });
      if (!res.ok) return setError(res.error);
      if (res.demo) {
        setLocal((m) => [{ id: `m${Date.now()}`, title: item.trim(), channel: kind, value: v, earnings: v, when: 'agora', manual: true }, ...m]);
        setNotice('Venda lançada (demonstração: fica só nesta tela).');
      } else {
        setNotice('Venda lançada. Ela já entrou nos seus números.');
        router.refresh();
      }
      setItem('');
      setValue('');
    });
  };

  const remove = (r: SaleItem) => {
    if (!window.confirm(`Apagar a venda "${r.title}"?`)) return;
    start(async () => {
      const res = await deleteSaleAction(r.id);
      if (!res.ok) return setNotice(res.error);
      setRemoved((s) => new Set(s).add(r.id));
      if (!res.demo) router.refresh();
    });
  };

  const kpis = [
    { label: 'Vendas', v: metricOf(now, 'sales'), b: metricOf(before, 'sales'), key: 'sales' as const },
    { label: 'Total vendido', v: now.revenue, b: before.revenue, key: 'revenue' as const },
    { label: 'Seus ganhos', v: now.earnings, b: before.earnings, key: 'earnings' as const },
    { label: 'Ticket médio', v: metricOf(now, 'ticket'), b: metricOf(before, 'ticket'), key: 'ticket' as const },
  ];

  return (
    <>
      <PageHeader
        title="Vendas"
        subtitle="Lojas parceiras, seus produtos e o que você vende pessoalmente, no mesmo lugar."
        action={<Segmented label="Período" options={PERIODS} value={period} onChange={setPeriod} />}
      />

      <div className="panel grid grid-cols-2 gap-px overflow-hidden bg-slate-100 lg:grid-cols-4">
        {kpis.map((k) => (
          <div key={k.label} className="bg-white p-5">
            <p className="text-xs font-medium text-slate-500">{k.label}</p>
            <p className="mt-1.5 font-display text-[1.6rem] font-bold leading-none tracking-tight text-domu-navy tabular-nums">{formatMetric(k.v, k.key, true)}</p>
            <p className="mt-2">
              <Delta value={change(k.v, k.b)} />
            </p>
          </div>
        ))}
      </div>

      <div className="mt-4 grid grid-cols-1 gap-4 xl:grid-cols-[minmax(0,1.5fr)_minmax(0,1fr)]">
        {/* Por canal */}
        <section className="panel overflow-x-auto p-5">
          <PanelTitle title="Vendas por canal" hint={`Últimos ${period} dias`} />
          {rows.length === 0 ? (
            <p className="mt-6 text-sm leading-relaxed text-slate-500">
              Nenhuma venda ainda. As da Shopee entram sozinhas com a sua conta conectada. As das outras lojas e as suas, você traz para cá lançando ao lado.
            </p>
          ) : (
            <table className="mt-3 w-full min-w-[560px] text-sm">
              <thead className="text-left text-[11px] uppercase tracking-wide text-slate-400">
                <tr>
                  <th className="pb-2 font-semibold">Canal</th>
                  <th className="pb-2 text-right font-semibold">Vendas</th>
                  <th className="pb-2 text-right font-semibold">Total vendido</th>
                  <th className="pb-2 text-right font-semibold">Seus ganhos</th>
                  <th className="w-[22%] pb-2 pl-4 font-semibold">Parte do total</th>
                </tr>
              </thead>
              <tbody>
                {rows.map(({ channel, t }) => {
                  const share = totalRevenue ? (t.revenue / totalRevenue) * 100 : 0;
                  return (
                    <tr key={channel} className="border-t border-slate-100">
                      <td className="py-2.5">
                        <span className="flex items-center gap-2.5 font-medium text-slate-700">
                          <ChannelIcon channel={channel} size={24} className="!rounded" />
                          {CHANNEL_LABELS[channel]}
                          {isOwnChannel(channel) && <span className="rounded bg-slate-100 px-1.5 py-0.5 text-[10px] font-semibold text-slate-500">próprio</span>}
                        </span>
                      </td>
                      <td className="py-2.5 text-right tabular-nums text-slate-700">{t.sales.toLocaleString('pt-BR')}</td>
                      <td className="py-2.5 text-right tabular-nums text-slate-700">{formatMetric(t.revenue, 'revenue', true)}</td>
                      <td className="py-2.5 text-right font-semibold tabular-nums text-domu-navy">{formatMetric(t.earnings, 'earnings', true)}</td>
                      <td className="py-2.5 pl-4">
                        <span className="flex items-center gap-2">
                          <span className="h-1.5 flex-1 overflow-hidden rounded-sm bg-slate-100">
                            <span className="block h-full rounded-sm bg-domu-blue" style={{ width: `${share}%` }} />
                          </span>
                          <span className="w-10 text-right text-xs tabular-nums text-slate-500">{share.toFixed(0)}%</span>
                        </span>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          )}
        </section>

        {/* Lançar venda própria */}
        <section className="panel p-5">
          <PanelTitle title="Lançar uma venda sua" hint="Vendeu pessoalmente ou recebeu um pedido no WhatsApp? Lance aqui e ela entra nos seus números." />
          <form onSubmit={add} className="mt-4 grid gap-3" noValidate>
            <div className="grid grid-cols-2 gap-1 rounded-md bg-slate-100 p-1" role="radiogroup" aria-label="Onde vendeu">
              {KINDS.map((k) => (
                <button
                  key={k.value}
                  type="button"
                  role="radio"
                  aria-checked={kind === k.value}
                  onClick={() => setKind(k.value)}
                  className={`min-h-[36px] rounded px-2 text-xs font-semibold transition ${kind === k.value ? 'bg-white text-domu-navy shadow-sm' : 'text-slate-500 hover:text-domu-navy'}`}
                >
                  {k.label}
                </button>
              ))}
            </div>
            <label className="grid gap-1.5 text-xs font-medium text-slate-600">
              O que foi vendido
              <input value={item} maxLength={120} onChange={(e) => setItem(e.target.value)} placeholder="Ex.: 2 vasos de suculenta" className={field} />
            </label>
            <div className="grid grid-cols-[1fr_auto] gap-2">
              <label className="grid gap-1.5 text-xs font-medium text-slate-600">
                Valor (R$)
                <input value={value} onChange={(e) => setValue(e.target.value)} inputMode="decimal" placeholder="0,00" className={field} />
              </label>
              <button type="submit" disabled={pending} className="btn-primary self-end disabled:opacity-60">
                <Plus className="h-4 w-4" aria-hidden /> Lançar
              </button>
            </div>
            {error && (
              <p className="text-sm text-red-600" role="alert">
                {error}
              </p>
            )}
            {notice && !error && (
              <p className="text-sm text-emerald-700" role="status">
                {notice}
              </p>
            )}
          </form>
        </section>
      </div>

      {/* Últimas vendas */}
      <section className="panel mt-4 p-5">
        <PanelTitle
          title="Últimas vendas"
          action={
            <label className="flex items-center gap-2 text-xs text-slate-500">
              Canal
              <select
                value={filter}
                onChange={(e) => setFilter(e.target.value as Channel | 'ALL')}
                className="h-9 rounded-md bg-slate-50 px-2 text-sm text-domu-navy outline-none ring-1 ring-slate-200 focus:ring-2 focus:ring-domu-blue"
              >
                <option value="ALL">Todos</option>
                {listChannels.map((c) => (
                  <option key={c} value={c}>
                    {CHANNEL_LABELS[c]}
                  </option>
                ))}
              </select>
            </label>
          }
        />
        {list.length === 0 ? (
          <p className="mt-6 text-sm text-slate-500">{filter === 'ALL' ? 'Nenhuma venda por enquanto.' : 'Nenhuma venda deste canal por enquanto.'}</p>
        ) : (
          <ul className="mt-3 divide-y divide-slate-100">
            {list.map((r) => (
              <li key={r.id} className="group flex items-center gap-3 py-2.5">
                {r.image ? (
                  <ProductThumb product={r.image} className="!rounded-md h-10 w-10 shrink-0" sizes="40px" />
                ) : (
                  <ChannelIcon channel={r.channel} size={40} className="!rounded-md" />
                )}
                <div className="min-w-0 flex-1">
                  <p className="truncate text-sm font-medium text-slate-800">{r.title}</p>
                  <p className="mt-0.5 flex items-center gap-1.5 text-xs text-slate-500">
                    <ChannelIcon channel={r.channel} size={14} className="!rounded-[3px]" /> {CHANNEL_LABELS[r.channel]} · {r.when}
                  </p>
                </div>
                <div className="text-right">
                  <p className="text-sm font-semibold text-domu-navy tabular-nums">{brl(r.value)}</p>
                  <p className="text-xs text-emerald-700 tabular-nums">{isOwnChannel(r.channel) ? 'venda sua' : `+${brl(r.earnings)} de comissão`}</p>
                </div>
                {r.manual && (demo ? r.id.startsWith('m') : true) && (
                  <button
                    type="button"
                    onClick={() => remove(r)}
                    disabled={pending}
                    aria-label={`Apagar a venda ${r.title}`}
                    className="flex h-9 w-9 shrink-0 items-center justify-center rounded-md text-slate-400 transition hover:bg-red-50 hover:text-red-600"
                  >
                    <Trash2 className="h-4 w-4" aria-hidden />
                  </button>
                )}
              </li>
            ))}
          </ul>
        )}
      </section>
    </>
  );
}
