import 'server-only';
import { createSign } from 'node:crypto';
import { unstable_cache } from 'next/cache';
import { SITE_URL } from '@/lib/seo';
import type { SearchData, SearchRow, SearchTotals } from './types';

/**
 * Como a loja aparece nas buscas do Google, pela API oficial do Search Console.
 * Dois jeitos de entrar (GSC_SITE_URL, padrão sc-domain:domutech.digital):
 * - conta de serviço do Google Cloud (GOOGLE_SERVICE_ACCOUNT_JSON, o arquivo JSON inteiro) adicionada como usuária no Search Console;
 * - ou a conta Google do dono da propriedade, autorizada uma vez (GOOGLE_OAUTH_CLIENT_ID, GOOGLE_OAUTH_CLIENT_SECRET e
 *   GOOGLE_OAUTH_REFRESH_TOKEN), para quando o Search Console não aceita a conta de serviço.
 * Cada loja só vê as páginas dela (filtro pelo endereço /<loja>). Os dados do Google chegam com 2 a 3 dias de atraso.
 */

const SITE = () => process.env.GSC_SITE_URL || 'sc-domain:domutech.digital';

type ServiceAccount = { client_email: string; private_key: string };

function serviceAccount(): ServiceAccount | null {
  const raw = process.env.GOOGLE_SERVICE_ACCOUNT_JSON;
  if (!raw) return null;
  try {
    const j = JSON.parse(raw) as Partial<ServiceAccount>;
    if (!j.client_email || !j.private_key) return null;
    return { client_email: j.client_email, private_key: j.private_key.replace(/\\n/g, '\n') };
  } catch {
    return null;
  }
}

function oauthUser(): { id: string; secret: string; refresh: string } | null {
  const id = process.env.GOOGLE_OAUTH_CLIENT_ID;
  const secret = process.env.GOOGLE_OAUTH_CLIENT_SECRET;
  const refresh = process.env.GOOGLE_OAUTH_REFRESH_TOKEN;
  return id && secret && refresh ? { id, secret, refresh } : null;
}

export const searchConsoleEnabled = () => Boolean(oauthUser() || serviceAccount());

let token: { value: string; exp: number } | null = null;

const b64url = (v: string | Buffer) => Buffer.from(v).toString('base64').replace(/=+$/, '').replace(/\+/g, '-').replace(/\//g, '_');

async function accessToken(): Promise<string> {
  if (token && token.exp > Date.now() + 60_000) return token.value;
  const user = oauthUser();
  if (user) {
    // Conta do dono: troca o refresh token (não vence enquanto o app estiver "Em produção") por um token de 1 hora.
    const res = await fetch('https://oauth2.googleapis.com/token', {
      method: 'POST',
      headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
      body: new URLSearchParams({ grant_type: 'refresh_token', client_id: user.id, client_secret: user.secret, refresh_token: user.refresh }),
      cache: 'no-store',
    });
    const data = (await res.json().catch(() => ({}))) as { access_token?: string; expires_in?: number; error_description?: string; error?: string };
    if (!res.ok || !data.access_token) throw new Error(`token: ${data.error_description ?? data.error ?? res.status}`);
    token = { value: data.access_token, exp: Date.now() + (data.expires_in ?? 3600) * 1000 };
    return token.value;
  }
  const sa = serviceAccount();
  if (!sa) throw new Error('sem conta de serviço');
  const now = Math.floor(Date.now() / 1000);
  const head = b64url(JSON.stringify({ alg: 'RS256', typ: 'JWT' }));
  const claim = b64url(
    JSON.stringify({ iss: sa.client_email, scope: 'https://www.googleapis.com/auth/webmasters.readonly', aud: 'https://oauth2.googleapis.com/token', iat: now, exp: now + 3600 }),
  );
  const signer = createSign('RSA-SHA256');
  signer.update(`${head}.${claim}`);
  const jwt = `${head}.${claim}.${b64url(signer.sign(sa.private_key))}`;
  const res = await fetch('https://oauth2.googleapis.com/token', {
    method: 'POST',
    headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
    body: new URLSearchParams({ grant_type: 'urn:ietf:params:oauth:grant-type:jwt-bearer', assertion: jwt }),
    cache: 'no-store',
  });
  const data = (await res.json().catch(() => ({}))) as { access_token?: string; expires_in?: number; error_description?: string };
  if (!res.ok || !data.access_token) throw new Error(`token: ${data.error_description ?? res.status}`);
  token = { value: data.access_token, exp: Date.now() + (data.expires_in ?? 3600) * 1000 };
  return token.value;
}

type ApiRow = { keys?: string[]; clicks: number; impressions: number; ctr: number; position: number };

async function query(body: Record<string, unknown>): Promise<ApiRow[]> {
  const res = await fetch(`https://searchconsole.googleapis.com/webmasters/v3/sites/${encodeURIComponent(SITE())}/searchAnalytics/query`, {
    method: 'POST',
    headers: { Authorization: `Bearer ${await accessToken()}`, 'Content-Type': 'application/json' },
    body: JSON.stringify(body),
    cache: 'no-store',
  });
  const data = (await res.json().catch(() => ({}))) as { rows?: ApiRow[]; error?: { message?: string } };
  if (!res.ok) throw new Error(`search console ${res.status}: ${data.error?.message ?? ''}`);
  return data.rows ?? [];
}

const iso = (d: Date) => d.toISOString().slice(0, 10);
const daysAgo = (n: number) => {
  const d = new Date();
  d.setUTCDate(d.getUTCDate() - n);
  return iso(d);
};

const escapeRe = (s: string) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

/** Só as páginas desta loja: /<loja> e /<loja>/p/... (com ou sem parâmetros). */
const storeFilter = (slug: string) => [{ filters: [{ dimension: 'page', operator: 'includingRegex', expression: `^${escapeRe(SITE_URL)}/${escapeRe(slug)}(/.*)?([?#].*)?$` }] }];

const totalsOf = (rows: ApiRow[]): SearchTotals => {
  const r = rows[0];
  return r ? { clicks: r.clicks, impressions: r.impressions, ctr: r.ctr, position: r.position } : { clicks: 0, impressions: 0, ctr: 0, position: 0 };
};
const toRow = (r: ApiRow): SearchRow => ({ key: r.keys?.[0] ?? '', clicks: r.clicks, impressions: r.impressions, ctr: r.ctr, position: r.position });

async function load(slug: string): Promise<SearchData> {
  // Últimos 28 dias com dados (o Google atrasa uns 3 dias) e os 28 dias anteriores, para comparar.
  const end = daysAgo(3);
  const start = daysAgo(30);
  const prevEnd = daysAgo(31);
  const prevStart = daysAgo(58);
  const f = storeFilter(slug);
  const base = { startDate: start, endDate: end, dimensionFilterGroups: f, dataState: 'all' };
  const [totals, previous, queries, pages, daily] = await Promise.all([
    query(base),
    query({ ...base, startDate: prevStart, endDate: prevEnd }),
    query({ ...base, dimensions: ['query'], rowLimit: 15 }),
    query({ ...base, dimensions: ['page'], rowLimit: 10 }),
    query({ ...base, dimensions: ['date'], rowLimit: 60 }),
  ]);
  return {
    start,
    end,
    totals: totalsOf(totals),
    previous: totalsOf(previous),
    queries: queries.map(toRow),
    pages: pages.map(toRow).map((r) => ({ ...r, key: r.key.replace(SITE_URL, '') || '/' })),
    daily: daily.map((r) => ({ date: r.keys?.[0] ?? '', clicks: r.clicks, impressions: r.impressions })).sort((a, b) => a.date.localeCompare(b.date)),
  };
}

/** Dados de busca da loja, guardados por 6 horas (o Google só atualiza uma vez por dia). */
export async function getSearchData(slug: string): Promise<{ ok: true; data: SearchData } | { ok: false; error: string }> {
  if (!searchConsoleEnabled()) return { ok: false, error: 'off' };
  try {
    const data = await unstable_cache(() => load(slug), ['gsc', slug], { revalidate: 6 * 3600, tags: [`gsc:${slug}`] })();
    return { ok: true, data };
  } catch (e) {
    console.error('[search-console]', e);
    return { ok: false, error: 'O Google não respondeu agora. Tente de novo mais tarde.' };
  }
}
