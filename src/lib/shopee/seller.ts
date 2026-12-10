import 'server-only';
import { createHmac, randomBytes } from 'node:crypto';
import type { SupabaseClient } from '@supabase/supabase-js';
import { open, seal, credentialsKeyConfigured } from '@/lib/crypto/secret-box';
import { SITE_URL } from '@/lib/seo';

/**
 * Loja do vendedor na Shopee: Shopee Open Platform (API v2), app da Domu como ISV.
 * Chaves do app no console (open.shopee.com → App List): SHOPEE_PARTNER_ID e SHOPEE_PARTNER_KEY.
 * SHOPEE_PARTNER_HOST: endereço da API (padrão o de produção; no teste, o do sandbox).
 * No app, o endereço de retorno (redirect URL domain) precisa liberar REDIRECT_URI abaixo.
 *
 * Assinatura: HMAC-SHA256 (hex) com a Partner Key sobre partner_id + caminho + timestamp
 * (+ access_token + shop_id nas chamadas da loja). O access_token vale 4 horas; o refresh_token,
 * 30 dias, e troca a cada renovação (o novo é gravado na hora).
 * **Nomes dos campos vêm da documentação: conferir na primeira conexão de verdade.**
 */

export const SHOPEE_PROVIDER = 'SHOPEE';
/** Cookie do login (estado e conta), 10 minutos, só nas rotas da Shopee. */
export const SHOPEE_OAUTH_COOKIE = 'ds_shopee_oauth';
export const SHOPEE_REDIRECT_URI = `${SITE_URL}/api/shopee/retorno`;

const host = () => (process.env.SHOPEE_PARTNER_HOST?.trim() || 'https://partner.shopeemobile.com').replace(/\/+$/, '');
const partnerId = () => Number(process.env.SHOPEE_PARTNER_ID?.trim());
const partnerKey = () => process.env.SHOPEE_PARTNER_KEY!.trim();

export const shopeeSellerConfigured = () =>
  Boolean(process.env.SHOPEE_PARTNER_ID?.trim() && Number.isFinite(partnerId()) && process.env.SHOPEE_PARTNER_KEY?.trim() && credentialsKeyConfigured());

export class ShopeeSellerError extends Error {
  constructor(
    message: string,
    public status: number,
    public code?: string,
  ) {
    super(message);
  }
}

const ts = () => Math.floor(Date.now() / 1000);
const sign = (base: string) => createHmac('sha256', partnerKey()).update(base).digest('hex');

/** Começo do login: estado contra falsificação (vai no endereço de retorno e num cookie). */
export function startShopeeAuth(): { url: string; state: string } {
  const state = randomBytes(18).toString('hex');
  const path = '/api/v2/shop/auth_partner';
  const t = ts();
  const q = new URLSearchParams({
    partner_id: String(partnerId()),
    timestamp: String(t),
    sign: sign(`${partnerId()}${path}${t}`),
    redirect: `${SHOPEE_REDIRECT_URI}?state=${state}`,
  });
  return { url: `${host()}${path}?${q}`, state };
}

type ShopeeEnvelope = { error?: string; message?: string; request_id?: string };
type TokenResponse = ShopeeEnvelope & { access_token?: string; refresh_token?: string; expire_in?: number };

async function call<T extends ShopeeEnvelope>(path: string, query: Record<string, string>, body?: unknown): Promise<T> {
  const res = await fetch(`${host()}${path}?${new URLSearchParams(query)}`, {
    method: body ? 'POST' : 'GET',
    headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
    body: body ? JSON.stringify(body) : undefined,
    signal: AbortSignal.timeout(15_000),
    cache: 'no-store',
  }).catch(() => null);
  if (!res) throw new ShopeeSellerError('A Shopee não respondeu. Tente de novo.', 0);
  const j = (await res.json().catch(() => null)) as T | null;
  // A Shopee responde 200 com "error" preenchido quando recusa.
  if (!res.ok || !j || j.error) throw new ShopeeSellerError(j?.message || j?.error || `Shopee respondeu ${res.status}.`, res.status, j?.error);
  return j;
}

/** Chamada sem loja (troca e renovação do token). */
function publicCall<T extends ShopeeEnvelope>(path: string, body: unknown) {
  const t = ts();
  return call<T>(path, { partner_id: String(partnerId()), timestamp: String(t), sign: sign(`${partnerId()}${path}${t}`) }, body);
}

/** Chamada da loja (GET), com o token dela. Listas vão separadas por vírgula. */
export function shopGet<T extends ShopeeEnvelope>(path: string, token: string, shopId: number, params: Record<string, string | number> = {}) {
  const t = ts();
  const query: Record<string, string> = {
    partner_id: String(partnerId()),
    timestamp: String(t),
    access_token: token,
    shop_id: String(shopId),
    sign: sign(`${partnerId()}${path}${t}${token}${shopId}`),
  };
  for (const [k, v] of Object.entries(params)) query[k] = String(v);
  return call<T>(path, query);
}

export const exchangeShopeeCode = (code: string, shopId: number) =>
  publicCall<TokenResponse>('/api/v2/auth/token/get', { code, shop_id: shopId, partner_id: partnerId() }).then(needToken);

const refresh = (refreshToken: string, shopId: number) =>
  publicCall<TokenResponse>('/api/v2/auth/access_token/get', { refresh_token: refreshToken, shop_id: shopId, partner_id: partnerId() }).then(needToken);

function needToken(t: TokenResponse) {
  if (!t.access_token) throw new ShopeeSellerError('A Shopee recusou a conexão.', 400);
  return t as TokenResponse & { access_token: string };
}

const expiresAt = (sec?: number) => new Date(Date.now() + Math.max(60, (sec ?? 14_400) - 300) * 1000).toISOString();

/** Grava a conexão nova (depois do login). Uma loja da Shopee só fica ligada a uma conta da Domu. */
export async function saveShopeeConnection(
  db: SupabaseClient,
  accountId: string,
  shopId: number,
  t: TokenResponse & { access_token: string },
): Promise<{ ok: true; name: string } | { ok: false; error: string }> {
  const info = await shopGet<ShopeeEnvelope & { shop_name?: string }>('/api/v2/shop/get_shop_info', t.access_token, shopId).catch(() => null);
  const { data: other } = await db
    .from('seller_connections')
    .select('account_id')
    .eq('provider', SHOPEE_PROVIDER)
    .eq('seller_id', shopId)
    .neq('account_id', accountId)
    .maybeSingle<{ account_id: string }>();
  if (other) return { ok: false, error: 'Essa loja da Shopee já está ligada a outra conta da Domu Sales.' };
  const { error } = await db.from('seller_connections').upsert(
    {
      account_id: accountId,
      provider: SHOPEE_PROVIDER,
      seller_id: shopId,
      nickname: info?.shop_name?.slice(0, 120) ?? null,
      access_token: seal(t.access_token),
      refresh_token: t.refresh_token ? seal(t.refresh_token) : null,
      expires_at: expiresAt(t.expire_in),
      status: 'CONNECTED',
      last_error: null,
    },
    { onConflict: 'account_id,provider' },
  );
  if (error) return { ok: false, error: 'Não deu para salvar a conexão. Tente de novo.' };
  return { ok: true, name: info?.shop_name ?? String(shopId) };
}

type ConnectionRow = { seller_id: number; access_token: string; refresh_token: string | null; expires_at: string; status: string };

/** Token válido da loja (renova se estiver para vencer). Sem conexão ou com conexão recusada: null. */
export async function shopeeSellerToken(db: SupabaseClient, accountId: string): Promise<{ token: string; shopId: number } | null> {
  const { data } = await db
    .from('seller_connections')
    .select('seller_id, access_token, refresh_token, expires_at, status')
    .eq('account_id', accountId)
    .eq('provider', SHOPEE_PROVIDER)
    .maybeSingle<ConnectionRow>();
  if (!data || data.status !== 'CONNECTED') return null;
  const shopId = Number(data.seller_id);
  if (new Date(data.expires_at).getTime() > Date.now()) return { token: open(data.access_token), shopId };
  if (!data.refresh_token) {
    await markShopeeError(db, accountId, 'A conexão com a Shopee venceu. Conecte de novo.');
    return null;
  }
  try {
    const t = await refresh(open(data.refresh_token), shopId);
    await db
      .from('seller_connections')
      .update({
        access_token: seal(t.access_token),
        refresh_token: t.refresh_token ? seal(t.refresh_token) : data.refresh_token,
        expires_at: expiresAt(t.expire_in),
      })
      .eq('account_id', accountId)
      .eq('provider', SHOPEE_PROVIDER);
    return { token: t.access_token, shopId };
  } catch (e) {
    // Recusa da Shopee (a pessoa tirou a autorização ou o refresh token passou de 30 dias sem uso).
    // Sem resposta ou erro 5xx: tenta de novo na próxima vez, sem derrubar a conexão.
    if (e instanceof ShopeeSellerError && e.status > 0 && e.status < 500) await markShopeeError(db, accountId, 'A Shopee pediu para conectar de novo.');
    return null;
  }
}

export async function markShopeeError(db: SupabaseClient, accountId: string, message: string) {
  await db
    .from('seller_connections')
    .update({ status: 'ERROR', last_error: message.slice(0, 300) })
    .eq('account_id', accountId)
    .eq('provider', SHOPEE_PROVIDER);
}
