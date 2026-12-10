/**
 * Números do painel na demonstração: uma série diária por canal, gerada com
 * semente fixa (sempre os mesmos números, no servidor e no navegador).
 * Quando o Supabase for ligado, isto vira a consulta de cliques e vendas.
 */

import type { Channel } from './channels';

/** Canais em que a loja de exemplo vende. */
export const METRIC_CHANNELS: Channel[] = ['SHOPEE', 'MERCADO_LIVRE', 'AMAZON', 'MAGALU', 'SHEIN', 'TIKTOK_SHOP', 'HOTMART', 'ESTOQUE_PROPRIO', 'PRESENCIAL'];

/** Venda própria: o valor inteiro é da pessoa (não é comissão). */
export const isOwnChannel = (c: Channel) => c === 'ESTOQUE_PROPRIO' || c === 'PRESENCIAL' || c === 'ML_LOJA' || c === 'SHOPEE_LOJA';

type Profile = { clicks: number; conv: number; ticket: number; pct: number };

const PROFILE: Record<string, Profile> = {
  SHOPEE: { clicks: 210, conv: 0.026, ticket: 72, pct: 0.08 },
  MERCADO_LIVRE: { clicks: 150, conv: 0.019, ticket: 165, pct: 0.07 },
  AMAZON: { clicks: 95, conv: 0.016, ticket: 190, pct: 0.05 },
  MAGALU: { clicks: 60, conv: 0.022, ticket: 98, pct: 0.08 },
  SHEIN: { clicks: 55, conv: 0.024, ticket: 85, pct: 0.09 },
  TIKTOK_SHOP: { clicks: 48, conv: 0.021, ticket: 64, pct: 0.1 },
  HOTMART: { clicks: 30, conv: 0.018, ticket: 97, pct: 0.4 },
  ESTOQUE_PROPRIO: { clicks: 34, conv: 0.035, ticket: 52, pct: 1 },
  PRESENCIAL: { clicks: 0, conv: 0, ticket: 58, pct: 1 },
};

/** Peso de cada dia da semana (domingo = 0): sexta e sábado vendem mais. */
const WEEKDAY = [1.05, 0.82, 0.86, 0.95, 0.98, 1.32, 1.75];

export type Totals = { clicks: number; sales: number; revenue: number; earnings: number };
export type Day = { date: Date; byChannel: Record<string, Totals> };

export const HISTORY_DAYS = 180;
/** "Hoje" da demonstração (fixo, para os números não mudarem de um dia para o outro). */
export const DEMO_TODAY = new Date(2026, 11, 8);

function rng(seed: number) {
  return () => {
    seed |= 0;
    seed = (seed + 0x6d2b79f5) | 0;
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function build(): Day[] {
  const rand = rng(20261208);
  const days: Day[] = [];
  for (let i = HISTORY_DAYS - 1; i >= 0; i--) {
    const date = new Date(DEMO_TODAY);
    date.setDate(date.getDate() - i);
    // A loja cresce ao longo do tempo: de 55% do volume atual, seis meses atrás, até 100%.
    const growth = 0.55 + 0.45 * ((HISTORY_DAYS - 1 - i) / (HISTORY_DAYS - 1));
    const week = WEEKDAY[date.getDay()];
    const byChannel: Record<string, Totals> = {};
    for (const c of METRIC_CHANNELS) {
      const p = PROFILE[c];
      const noise = () => 0.75 + rand() * 0.5;
      const clicks = Math.round(p.clicks * growth * week * noise());
      const sales =
        c === 'PRESENCIAL' ? Math.round(1.3 * growth * week * noise() - 0.6 + rand()) : Math.round(clicks * p.conv * noise() + rand() * 0.6);
      const revenue = Math.max(0, sales) * p.ticket * (0.85 + rand() * 0.3);
      byChannel[c] = { clicks, sales: Math.max(0, sales), revenue, earnings: revenue * p.pct };
    }
    days.push({ date, byChannel });
  }
  return days;
}

export const HISTORY: Day[] = build();

export type Period = 7 | 30 | 90;
export type MetricKey = 'revenue' | 'earnings' | 'sales' | 'clicks' | 'conversion' | 'ticket';

export const METRICS: { key: MetricKey; label: string; hint: string; money?: boolean; pct?: boolean }[] = [
  { key: 'earnings', label: 'Seus ganhos', hint: 'Comissões mais o que você vendeu dos seus produtos', money: true },
  { key: 'revenue', label: 'Total vendido', hint: 'Soma do valor de todas as vendas feitas pela sua loja', money: true },
  { key: 'sales', label: 'Vendas', hint: 'Pedidos confirmados em todos os canais' },
  { key: 'clicks', label: 'Cliques', hint: 'Cliques nos produtos da sua loja' },
  { key: 'conversion', label: 'Conversão', hint: 'De cada 100 cliques, quantos viraram venda', pct: true },
  { key: 'ticket', label: 'Ticket médio', hint: 'Valor médio de cada venda', money: true },
];

const empty = (): Totals => ({ clicks: 0, sales: 0, revenue: 0, earnings: 0 });

function add(a: Totals, b: Totals) {
  a.clicks += b.clicks;
  a.sales += b.sales;
  a.revenue += b.revenue;
  a.earnings += b.earnings;
}

/** Soma de um dia, de todos os canais ou de um só. */
export function dayTotals(day: Day, channel: Channel | 'ALL'): Totals {
  if (channel !== 'ALL') return day.byChannel[channel] ?? empty();
  const t = empty();
  for (const v of Object.values(day.byChannel)) add(t, v);
  return t;
}

export function sumDays(days: Day[], channel: Channel | 'ALL'): Totals {
  const t = empty();
  for (const d of days) add(t, dayTotals(d, channel));
  return t;
}

export function metricOf(t: Totals, key: MetricKey): number {
  if (key === 'conversion') return t.clicks ? (t.sales / t.clicks) * 100 : 0;
  if (key === 'ticket') return t.sales ? t.revenue / t.sales : 0;
  return t[key];
}

/** Os dias do período escolhido e os do período anterior, de mesmo tamanho. */
export function periodDays(period: Period, history: Day[] = HISTORY) {
  return { current: history.slice(-period), previous: history.slice(-period * 2, -period) };
}

/** Canais que aparecem num histórico (os que tiveram clique ou venda), na ordem de METRIC_CHANNELS e depois os outros. */
export function activeChannels(history: Day[]): Channel[] {
  const seen = new Set<string>();
  for (const d of history) for (const [c, t] of Object.entries(d.byChannel)) if (t.clicks || t.sales) seen.add(c);
  const known = METRIC_CHANNELS.filter((c) => seen.has(c));
  return [...known, ...(Array.from(seen).filter((c) => !known.includes(c as Channel)) as Channel[])];
}

/*
 * Histórico que vai do servidor para a tela: a data vira texto (AAAA-MM-DD) e volta a ser
 * data no navegador, sem fuso (dia local), para servidor e navegador mostrarem o mesmo dia.
 */
export type SerialDay = { d: string; c: Record<string, Totals> };

export const dayKey = (d: Date) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;

export function fromKey(key: string): Date {
  const [y, m, d] = key.split('-').map(Number);
  return new Date(y, m - 1, d);
}

const cents = (v: number) => Math.round(v * 100) / 100;

/** Canais sem nada no dia ficam de fora e os valores vão em centavos (menos dados para a tela). */
export const serialize = (days: Day[]): SerialDay[] =>
  days.map((d) => ({
    d: dayKey(d.date),
    c: Object.fromEntries(
      Object.entries(d.byChannel)
        .filter(([, t]) => t.clicks || t.sales)
        .map(([k, t]) => [k, { clicks: t.clicks, sales: t.sales, revenue: cents(t.revenue), earnings: cents(t.earnings) }]),
    ),
  }));
export const hydrate = (days: SerialDay[]): Day[] => days.map((d) => ({ date: fromKey(d.d), byChannel: d.c }));

/** Uma série contínua de `count` dias até `today`, com zero nos dias sem nada. */
export function fillDays(today: Date, count: number, rows: { day: string; channel: string; t: Totals }[]): Day[] {
  const byKey = new Map<string, Record<string, Totals>>();
  for (const r of rows) {
    const day = byKey.get(r.day) ?? {};
    day[r.channel] = r.t;
    byKey.set(r.day, day);
  }
  const out: Day[] = [];
  for (let i = count - 1; i >= 0; i--) {
    const date = new Date(today.getFullYear(), today.getMonth(), today.getDate() - i);
    out.push({ date, byChannel: byKey.get(dayKey(date)) ?? {} });
  }
  return out;
}

/** Variação em % contra o período anterior (null quando não dá para comparar). */
export const change = (now: number, before: number) => (before ? ((now - before) / before) * 100 : null);

export function formatMetric(v: number, key: MetricKey, compact = false): string {
  const m = METRICS.find((x) => x.key === key)!;
  if (m.pct) return `${v.toLocaleString('pt-BR', { maximumFractionDigits: 1, minimumFractionDigits: 1 })}%`;
  if (m.money) {
    if (compact && v >= 10000) return `R$ ${(v / 1000).toLocaleString('pt-BR', { maximumFractionDigits: 1 })} mil`;
    return v.toLocaleString('pt-BR', { style: 'currency', currency: 'BRL', maximumFractionDigits: compact ? 0 : 2 });
  }
  return Math.round(v).toLocaleString('pt-BR');
}

export const WEEKDAY_LABELS = ['Dom', 'Seg', 'Ter', 'Qua', 'Qui', 'Sex', 'Sáb'];
const MONTHS = ['jan', 'fev', 'mar', 'abr', 'mai', 'jun', 'jul', 'ago', 'set', 'out', 'nov', 'dez'];
// Datas montadas à mão: o mesmo texto no servidor e no navegador (sem diferença de Intl).
export const shortDate = (d: Date) => `${String(d.getDate()).padStart(2, '0')} ${MONTHS[d.getMonth()]}`;
export const longDate = (d: Date) => `${WEEKDAY_LABELS[d.getDay()].toLowerCase()}, ${shortDate(d)}`;

/** Últimas vendas (lista da tela de vendas), geradas a partir dos produtos de exemplo. */
export type SaleRow = { id: string; productId: string; channel: Channel; value: number; earnings: number; minutesAgo: number };
