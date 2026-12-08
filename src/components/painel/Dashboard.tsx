'use client';

import { useMemo, useState } from 'react';
import Link from 'next/link';
import { ArrowRight, ExternalLink, Lightbulb, TrendingDown, TrendingUp, X } from 'lucide-react';
import { ChannelIcon, ProductThumb } from '@/components/brand';
import { Delta, PageHeader, PanelTitle, Segmented } from '@/components/painel/ui';
import TrendChart from '@/components/painel/TrendChart';
import { CHANNEL_LABELS, type Channel } from '@/lib/channels';
import { brl, DEMO_TIPS } from '@/lib/demo';
import type { PanelProduct } from '@/lib/painel/queries';
import {
  change,
  activeChannels,
  dayTotals,
  hydrate,
  formatMetric,
  metricOf,
  METRICS,
  periodDays,
  shortDate,
  sumDays,
  WEEKDAY_LABELS,
  type SerialDay,
  type MetricKey,
  type Period,
} from '@/lib/metrics';

const PERIODS: { value: Period; label: string }[] = [
  { value: 7, label: '7 dias' },
  { value: 30, label: '30 dias' },
  { value: 90, label: '90 dias' },
];

/** Métricas que são taxa ou média (não se somam dia a dia). */
const RATIO: MetricKey[] = ['conversion', 'ticket'];
/** Vendas presenciais não têm clique: ficam fora das métricas de clique. */
const needsClicks = (m: MetricKey) => m === 'clicks' || m === 'conversion';

export default function Dashboard({
  firstName,
  storeSlug,
  history: serial,
  products,
  demo,
}: {
  firstName: string;
  storeSlug: string | null;
  history: SerialDay[];
  products: PanelProduct[];
  demo: boolean;
}) {
  const history = useMemo(() => hydrate(serial), [serial]);
  const channels = useMemo(() => activeChannels(history), [history]);
  const today = history[history.length - 1].date;
  const noData = !demo && channels.length === 0;
  const [period, setPeriod] = useState<Period>(30);
  const [channel, setChannel] = useState<Channel | 'ALL'>('ALL');
  const [metric, setMetric] = useState<MetricKey>('earnings');
  const meta = METRICS.find((m) => m.key === metric)!;

  const data = useMemo(() => {
    const { current, previous } = periodDays(period, history);
    const now = sumDays(current, channel);
    const before = sumDays(previous, channel);
    const points = current.map((d, i) => ({
      date: d.date,
      value: metricOf(dayTotals(d, channel), metric),
      previous: metricOf(dayTotals(previous[i], channel), metric),
    }));
    const byChannel = channels.filter((c) => !(needsClicks(metric) && c === 'PRESENCIAL'))
      .map((c) => ({ channel: c, value: metricOf(sumDays(current, c), metric), before: metricOf(sumDays(previous, c), metric) }))
      .sort((a, b) => b.value - a.value);
    const weekday = WEEKDAY_LABELS.map((label, wd) => {
      const days = current.filter((d) => d.date.getDay() === wd);
      const v = metricOf(sumDays(days, channel), metric);
      return { label, value: RATIO.includes(metric) || !days.length ? v : v / days.length };
    });
    return { now, before, points, byChannel, weekday };
  }, [period, channel, metric, history, channels]);

  const start = periodDays(period, history).current[0].date;
  const top = products.filter((p) => channel === 'ALL' || p.channel === channel)
    .sort((a, b) => b.sales7d - a.sales7d)
    .slice(0, 5);
  const maxBar = Math.max(...data.byChannel.map((b) => b.value), 1);
  const maxWeek = Math.max(...data.weekday.map((w) => w.value), 1);
  const bestDay = data.weekday.reduce((a, b) => (b.value > a.value ? b : a));

  return (
    <>
      <PageHeader
        title={`Olá, ${firstName}`}
        subtitle={`Seus números de ${shortDate(start)} a ${shortDate(today)}, comparados com os ${period} dias anteriores.`}
        action={
          <>
            <Segmented label="Período" options={PERIODS} value={period} onChange={setPeriod} />
            {storeSlug && (
              <Link href={`/${storeSlug}`} target="_blank" className="btn-ghost h-11 border-0 shadow-[0_1px_2px_rgb(15_23_42/0.06)]">
                Abrir minha loja <ExternalLink className="h-4 w-4" aria-hidden />
              </Link>
            )}
          </>
        }
      />

      {noData && (
        <div className="panel mb-5 flex flex-col gap-3 border-l-4 border-domu-blue p-5 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <p className="font-semibold text-domu-navy">Seus números aparecem aqui a partir da primeira visita</p>
            <p className="mt-1 text-sm text-slate-500">Cada clique nos produtos e cada venda que você lançar entram no gráfico. Coloque o link da loja na bio e no status.</p>
          </div>
          <Link href="/painel/lojas" className="btn-dark shrink-0">
            Divulgar minha loja
          </Link>
        </div>
      )}

      {/* Filtro de canal */}
      <div className="-mx-1 mb-5 flex gap-1.5 overflow-x-auto px-1 pb-1" role="group" aria-label="Filtrar por canal">
        <FilterChip on={channel === 'ALL'} onClick={() => setChannel('ALL')}>
          Todos os canais
        </FilterChip>
        {channels.map((c) => (
          <FilterChip key={c} on={channel === c} onClick={() => setChannel(channel === c ? 'ALL' : c)}>
            <ChannelIcon channel={c} size={18} className="!rounded" />
            {CHANNEL_LABELS[c]}
          </FilterChip>
        ))}
      </div>

      {/* Indicadores: clique em um para ver no gráfico */}
      <div className="panel grid grid-cols-2 gap-px overflow-hidden bg-slate-100 sm:grid-cols-3 xl:grid-cols-6" role="group" aria-label="Escolha o número do gráfico">
        {METRICS.map((m) => {
          const now = metricOf(data.now, m.key);
          const before = metricOf(data.before, m.key);
          const on = metric === m.key;
          return (
            <button
              key={m.key}
              type="button"
              aria-pressed={on}
              onClick={() => setMetric(m.key)}
              title={m.hint}
              className={`relative p-4 text-left transition sm:p-5 ${on ? 'bg-[#EEF4FF]' : 'bg-white hover:bg-slate-50'}`}
            >
              <span className={`absolute inset-x-0 top-0 h-0.5 transition ${on ? 'bg-domu-blue' : 'bg-transparent'}`} />
              <span className="block text-xs font-medium text-slate-500">{m.label}</span>
              <span className="mt-1.5 block font-display text-[1.45rem] font-bold leading-none tracking-tight text-domu-navy tabular-nums">
                {channel === 'PRESENCIAL' && needsClicks(m.key) ? '—' : formatMetric(now, m.key, true)}
              </span>
              <span className="mt-2 block">
                <Delta value={change(now, before)} />
              </span>
            </button>
          );
        })}
      </div>

      <div className="mt-4 grid grid-cols-1 gap-4 xl:grid-cols-[minmax(0,2fr)_minmax(0,1fr)]">
        {/* Gráfico principal */}
        <section className="panel flex flex-col p-5">
          <PanelTitle
            title={`${meta.label}${channel === 'ALL' ? '' : ` · ${CHANNEL_LABELS[channel]}`}`}
            hint={meta.hint}
            action={
              <div className="flex shrink-0 items-center gap-4 text-xs text-slate-500">
                <span className="flex items-center gap-1.5">
                  <span className="h-0.5 w-4 bg-domu-blue" /> Este período
                </span>
                <span className="flex items-center gap-1.5">
                  <span className="w-4 border-t-[1.5px] border-dashed border-[#A3ACBA]" /> Anterior
                </span>
              </div>
            }
          />
          <div className="relative mt-4 min-h-[300px] flex-1 overflow-hidden">
            <TrendChart points={data.points} metric={metric} />
          </div>
        </section>

        {/* Por canal */}
        <section className="panel p-5">
          <PanelTitle title="Por canal" hint={`${meta.label} de cada canal. Toque para filtrar.`} />
          {data.byChannel.length === 0 && <p className="mt-6 text-sm text-slate-500">Nenhum clique ou venda ainda.</p>}
          <ul className="mt-4 grid gap-1">
            {data.byChannel.map((b) => {
              const on = channel === b.channel;
              return (
                <li key={b.channel}>
                  <button
                    type="button"
                    onClick={() => setChannel(on ? 'ALL' : b.channel)}
                    aria-pressed={on}
                    className={`grid w-full grid-cols-[28px_1fr_auto] items-center gap-x-3 rounded-md px-2 py-1.5 text-left transition hover:bg-slate-50 ${on ? 'bg-domu-blue-soft/60' : ''}`}
                  >
                    <ChannelIcon channel={b.channel} size={28} />
                    <span className="min-w-0">
                      <span className="flex items-baseline justify-between gap-2">
                        <span className="truncate text-sm font-medium text-slate-700">{CHANNEL_LABELS[b.channel]}</span>
                      </span>
                      <span className="mt-1.5 block h-1.5 overflow-hidden rounded-sm bg-slate-100">
                        <span className="block h-full rounded-sm bg-domu-blue transition-[width] duration-500" style={{ width: `${(b.value / maxBar) * 100}%` }} />
                      </span>
                    </span>
                    <span className="text-right">
                      <span className="block text-sm font-semibold text-domu-navy tabular-nums">{formatMetric(b.value, metric, true)}</span>
                      <Delta value={change(b.value, b.before)} />
                    </span>
                  </button>
                </li>
              );
            })}
          </ul>
        </section>
      </div>

      <div className="mt-4 grid grid-cols-1 gap-4 lg:grid-cols-2 2xl:grid-cols-[minmax(0,1fr)_minmax(0,1.3fr)_minmax(0,1fr)]">
        {/* Dia da semana */}
        <section className="panel p-5">
          <PanelTitle
            title="Melhor dia da semana"
            hint={`${meta.label}${RATIO.includes(metric) ? '' : ', média por dia'}. ${bestDay.label} é o seu dia mais forte.`}
          />
          <div className="mt-5 grid h-56 grid-cols-7 items-end gap-2">
            {data.weekday.map((w) => {
              const best = w === bestDay;
              return (
                <div key={w.label} className="group relative flex h-full flex-col items-center justify-end gap-2">
                  <span className="pointer-events-none absolute -top-1 z-10 whitespace-nowrap rounded-md bg-domu-navy px-2 py-1 text-[11px] font-semibold text-white opacity-0 transition group-hover:opacity-100">
                    {formatMetric(w.value, metric)}
                  </span>
                  {best && <span className="text-[11px] font-semibold text-domu-navy tabular-nums group-hover:opacity-0">{formatMetric(w.value, metric, true)}</span>}
                  <span
                    className={`w-full max-w-[44px] rounded-t-[4px] transition-[height] duration-500 ${best ? 'bg-domu-blue' : 'bg-domu-blue/25 group-hover:bg-domu-blue/45'}`}
                    style={{ height: `${Math.max(4, (w.value / maxWeek) * 78)}%` }}
                  />
                  <span className={`text-xs ${best ? 'font-semibold text-domu-navy' : 'text-slate-500'}`}>{w.label}</span>
                </div>
              );
            })}
          </div>
        </section>

        {/* Produtos */}
        <section className="panel p-5">
          <PanelTitle
            title="Produtos que mais vendem"
            hint="Últimos 7 dias"
            action={
              <Link href="/painel/produtos" className="text-sm font-semibold text-domu-blue hover:underline">
                Ver todos
              </Link>
            }
          />
          {top.length === 0 ? (
            <p className="mt-6 text-sm text-slate-500">Nenhum produto deste canal na sua loja ainda.</p>
          ) : (
            <table className="mt-3 w-full table-fixed text-sm">
              <thead className="text-left text-[11px] uppercase tracking-wide text-slate-400">
                <tr>
                  <th className="pb-2 font-semibold">Produto</th>
                  <th className="w-16 pb-2 text-right font-semibold">Vendas</th>
                  <th className="hidden w-28 pb-2 pl-4 text-right font-semibold sm:table-cell">Conversão</th>
                </tr>
              </thead>
              <tbody>
                {top.map((p) => {
                  const conv = p.clicks7d ? (p.sales7d / p.clicks7d) * 100 : 0;
                  return (
                    <tr key={p.id} className="border-t border-slate-100">
                      <td className="py-2.5">
                        <div className="flex items-center gap-3">
                          <ProductThumb product={p} className="!rounded-md h-10 w-10 shrink-0" sizes="40px" />
                          <div className="min-w-0">
                            <p className="truncate font-medium text-slate-800">{p.title}</p>
                            <p className="mt-0.5 flex items-center gap-1.5 text-xs text-slate-500">
                              <ChannelIcon channel={p.channel} size={14} className="!rounded-[3px]" /> {brl(p.price)}
                            </p>
                          </div>
                        </div>
                      </td>
                      <td className="py-2.5 text-right font-semibold text-domu-navy tabular-nums">{p.sales7d}</td>
                      <td className={`hidden py-2.5 text-right tabular-nums sm:table-cell ${conv < 1.5 ? 'text-amber-700' : 'text-slate-600'}`}>
                        {conv.toLocaleString('pt-BR', { maximumFractionDigits: 1, minimumFractionDigits: 1 })}%
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          )}
        </section>

        {/* Dicas */}
        <section className="panel p-5 lg:col-span-2 2xl:col-span-1">
          <PanelTitle
            title="Dicas da semana"
            action={
              <Link href="/painel/dicas" className="flex items-center gap-1 text-sm font-semibold text-domu-blue hover:underline">
                Todas <ArrowRight className="h-3.5 w-3.5" aria-hidden />
              </Link>
            }
          />
          {!demo && (
            <p className="mt-4 text-sm leading-relaxed text-slate-500">
              As dicas da IA chegam toda segunda, a partir dos números da sua loja. Enquanto isso, o resumo da semana já está em Dicas da IA.
            </p>
          )}
          <ul className={`mt-3 divide-y divide-slate-100 ${demo ? '' : 'hidden'}`}>
            {DEMO_TIPS.map((t) => (
              <li key={t.title} className="flex gap-3 py-3">
                <TipIcon tone={t.tone} />
                <div className="min-w-0">
                  <p className="text-[13px] font-semibold leading-snug text-domu-navy">{t.title}</p>
                  <p className="mt-0.5 line-clamp-2 text-xs leading-relaxed text-slate-500">{t.body}</p>
                </div>
              </li>
            ))}
          </ul>
        </section>
      </div>
    </>
  );
}

function FilterChip({ on, onClick, children }: { on: boolean; onClick: () => void; children: React.ReactNode }) {
  return (
    <button
      type="button"
      aria-pressed={on}
      onClick={onClick}
      className={`inline-flex h-9 shrink-0 items-center gap-2 whitespace-nowrap rounded-md px-3 text-[13px] font-medium transition active:scale-[.97] ${
        on ? 'bg-domu-navy text-white' : 'bg-white text-slate-600 shadow-[0_1px_2px_rgb(15_23_42/0.06)] hover:text-domu-navy'
      }`}
    >
      {children}
      {on && children !== 'Todos os canais' && <X className="h-3.5 w-3.5 opacity-70" aria-hidden />}
    </button>
  );
}

export function TipIcon({ tone }: { tone: 'up' | 'warn' | 'idea' }) {
  const Icon = tone === 'warn' ? TrendingDown : tone === 'up' ? TrendingUp : Lightbulb;
  const cls = tone === 'warn' ? 'bg-amber-50 text-amber-700' : tone === 'up' ? 'bg-emerald-50 text-emerald-700' : 'bg-domu-blue-soft text-domu-blue';
  return (
    <span className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-md ${cls}`}>
      <Icon className="h-4 w-4" aria-hidden />
    </span>
  );
}
