import type { SupabaseClient } from '@supabase/supabase-js';
import type { Plan } from '@/lib/auth/rules';

/** Resultado de uma função do banco: as linhas, ou o motivo de não ter vindo. */
export type Rows<T> = { rows: T[]; missing: boolean; error: string | null };

const num = (v: unknown) => Number(v ?? 0) || 0;

/** Chama uma função SQL. Função que não existe = migração 0007 ainda não rodada. */
async function rpc<T>(db: SupabaseClient, fn: string, args: Record<string, unknown>, map: (r: Record<string, unknown>) => T): Promise<Rows<T>> {
  const { data, error } = await db.rpc(fn, args);
  if (error) {
    const missing = error.code === 'PGRST202' || error.code === '42883' || /could not find the function/i.test(error.message);
    return { rows: [], missing, error: missing ? null : error.message };
  }
  return {
    rows: ((data as Record<string, unknown>[]) || []).map(map),
    missing: false,
    error: null,
  };
}

/** Busca digitada na tela: tira os curingas do ILIKE e limita o tamanho. */
export const cleanSearch = (q: string | undefined) =>
  (q || '')
    .replace(/[%_\\]/g, ' ')
    .trim()
    .slice(0, 80);

export type DailyRow = {
  day: string;
  signups: number;
  visits: number;
  clicks: number;
  sales: number;
  amount: number;
};

export const getDaily = (db: SupabaseClient, days: number) =>
  rpc<DailyRow>(db, 'interno_daily', { p_days: days }, (r) => ({
    day: String(r.day),
    signups: num(r.signups),
    visits: num(r.visits),
    clicks: num(r.clicks),
    sales: num(r.sales),
    amount: num(r.amount),
  }));

export type AccountRow = {
  id: string;
  name: string;
  email: string;
  plan: Plan;
  phone: string | null;
  createdAt: string;
  lastLoginAt: string | null;
  lockedUntil: string | null;
  stores: number;
  publishedStores: number;
  products: number;
  ownProducts: number;
  clicks30: number;
  sales30: number;
  sessions: number;
};

export const getAccounts = (db: SupabaseClient, search: string, limit = 500) =>
  rpc<AccountRow>(db, 'interno_accounts', { p_search: search || null, p_limit: limit }, (r) => ({
    id: String(r.id),
    name: String(r.name ?? ''),
    email: String(r.email ?? ''),
    plan: (r.plan === 'PRO' ? 'PRO' : 'ESSENCIAL') as Plan,
    phone: (r.phone as string) || null,
    createdAt: String(r.created_at),
    lastLoginAt: (r.last_login_at as string) || null,
    lockedUntil: (r.locked_until as string) || null,
    stores: num(r.stores),
    publishedStores: num(r.published_stores),
    products: num(r.products),
    ownProducts: num(r.own_products),
    clicks30: num(r.clicks_30),
    sales30: num(r.sales_30),
    sessions: num(r.sessions),
  }));

export type StoreRow = {
  id: string;
  slug: string;
  name: string;
  color: string;
  published: boolean;
  createdAt: string;
  updatedAt: string | null;
  accountId: string;
  ownerName: string;
  ownerEmail: string;
  ownerPlan: Plan;
  products: number;
  ownProducts: number;
  visits7: number;
  clicks7: number;
  visits30: number;
  clicks30: number;
};

export const getStores = (db: SupabaseClient, search: string, limit = 500) =>
  rpc<StoreRow>(db, 'interno_stores', { p_search: search || null, p_limit: limit }, (r) => ({
    id: String(r.id),
    slug: String(r.slug),
    name: String(r.name ?? ''),
    color: String(r.color || '#0560F0'),
    published: Boolean(r.published),
    createdAt: String(r.created_at),
    updatedAt: (r.updated_at as string) || null,
    accountId: String(r.account_id),
    ownerName: String(r.owner_name ?? ''),
    ownerEmail: String(r.owner_email ?? ''),
    ownerPlan: (r.owner_plan === 'PRO' ? 'PRO' : 'ESSENCIAL') as Plan,
    products: num(r.products),
    ownProducts: num(r.own_products),
    visits7: num(r.visits_7),
    clicks7: num(r.clicks_7),
    visits30: num(r.visits_30),
    clicks30: num(r.clicks_30),
  }));

export type ChannelRow = {
  channel: string;
  products: number;
  accounts: number;
  programsOn: number;
  tags: number;
  clicks: number;
  sales: number;
  amount: number;
};

export const getChannels = (db: SupabaseClient, days: number) =>
  rpc<ChannelRow>(db, 'interno_channels', { p_days: days }, (r) => ({
    channel: String(r.channel),
    products: num(r.products),
    accounts: num(r.accounts),
    programsOn: num(r.programs_on),
    tags: num(r.tags),
    clicks: num(r.clicks),
    sales: num(r.sales),
    amount: num(r.amount),
  }));

/** Contagem de uma consulta feita com { count: 'exact', head: true }. */
export async function countOf(q: PromiseLike<{ count: number | null }>): Promise<number> {
  return (await q).count ?? 0;
}

/** Datas na tela. */
export function fmtDate(iso: string | null, withTime = false): string {
  if (!iso) return '—';
  return new Date(iso).toLocaleString('pt-BR', {
    timeZone: 'America/Sao_Paulo',
    day: '2-digit',
    month: '2-digit',
    year: '2-digit',
    ...(withTime ? { hour: '2-digit', minute: '2-digit' } : {}),
  });
}

export function fmtAgo(iso: string | null): string {
  if (!iso) return 'nunca';
  const min = Math.floor((Date.now() - new Date(iso).getTime()) / 60_000);
  if (min < 1) return 'agora';
  if (min < 60) return `há ${min} min`;
  const h = Math.floor(min / 60);
  if (h < 24) return `há ${h} h`;
  const d = Math.floor(h / 24);
  if (d < 30) return d === 1 ? 'ontem' : `há ${d} dias`;
  return fmtDate(iso);
}

export const brl = (n: number, cents = false) =>
  n.toLocaleString('pt-BR', {
    style: 'currency',
    currency: 'BRL',
    minimumFractionDigits: cents ? 2 : 0,
    maximumFractionDigits: cents ? 2 : 0,
  });

export const int = (n: number) => n.toLocaleString('pt-BR');
