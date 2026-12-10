import 'server-only';
import { createHash, randomBytes } from 'node:crypto';
import type { SupabaseClient } from '@supabase/supabase-js';
import { open, seal, credentialsKeyConfigured } from '@/lib/crypto/secret-box';
import { SITE_URL } from '@/lib/seo';

/**
 * Loja do vendedor no Mercado Livre: login oficial do ML (OAuth com PKCE), com o app da Domu
 * (ML_CLIENT_ID / ML_CLIENT_SECRET). No app do DevCenter, o endereço de retorno precisa ser
 * exatamente REDIRECT_URI abaixo, com as permissões de leitura e "offline_access" (refresh token).
 * O token de acesso vale 6 horas; o refresh token troca a cada uso (o novo é gravado na hora).
 */

const API = 'https://api.mercadolibre.com';
const AUTH = 'https://auth.mercadolivre.com.br/authorization';
export const ML_PROVIDER = 'MERCADO_LIVRE';
/** Cookie do login (estado, verificador do PKCE e conta), 10 minutos, só nas rotas do ML. */
export const OAUTH_COOKIE = 'ds_ml_oauth';
export const REDIRECT_URI = `${SITE_URL}/api/mercadolivre/retorno`;

export const mlSellerConfigured = () => Boolean(process.env.ML_CLIENT_ID?.trim() && process.env.ML_CLIENT_SECRET?.trim() && credentialsKeyConfigured());

export class MlApiError extends Error {
  constructor(
    message: string,
    public status: number,
  ) {
    super(message);
  }
}

const b64url = (b: Buffer) => b.toString('base64').replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');

/** Começo do login: estado contra falsificação e o par do PKCE (o verificador fica num cookie). */
export function startAuth(): { url: string; state: string; verifier: string } {
  const state = b64url(randomBytes(24));
  const verifier = b64url(randomBytes(48));
  const challenge = b64url(createHash('sha256').update(verifier).digest());
  const q = new URLSearchParams({
    response_type: 'code',
    client_id: process.env.ML_CLIENT_ID!.trim(),
    redirect_uri: REDIRECT_URI,
    state,
    code_challenge: challenge,
    code_challenge_method: 'S256',
  });
  return { url: `${AUTH}?${q}`, state, verifier };
}

type TokenResponse = { access_token: string; refresh_token?: string; expires_in?: number; user_id?: number };

async function tokenRequest(body: Record<string, string>): Promise<TokenResponse> {
  const res = await fetch(`${API}/oauth/token`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/x-www-form-urlencoded', Accept: 'application/json' },
    body: new URLSearchParams({ client_id: process.env.ML_CLIENT_ID!.trim(), client_secret: process.env.ML_CLIENT_SECRET!.trim(), ...body }),
    signal: AbortSignal.timeout(10_000),
    cache: 'no-store',
  }).catch(() => null);
  if (!res) throw new MlApiError('O Mercado Livre não respondeu. Tente de novo.', 0);
  const j = (await res.json().catch(() => null)) as (TokenResponse & { error?: string; message?: string }) | null;
  if (!res.ok || !j?.access_token) throw new MlApiError(j?.message || j?.error || 'O Mercado Livre recusou a conexão.', res.status);
  return j;
}

export const exchangeCode = (code: string, verifier: string) => tokenRequest({ grant_type: 'authorization_code', code, redirect_uri: REDIRECT_URI, code_verifier: verifier });

export async function mlGet<T>(path: string, token: string): Promise<T> {
  const res = await fetch(`${API}${path}`, {
    headers: { Authorization: `Bearer ${token}`, Accept: 'application/json' },
    signal: AbortSignal.timeout(15_000),
    cache: 'no-store',
  }).catch(() => null);
  if (!res) throw new MlApiError('O Mercado Livre não respondeu.', 0);
  if (!res.ok) {
    const j = (await res.json().catch(() => null)) as { message?: string } | null;
    throw new MlApiError(j?.message || `Mercado Livre respondeu ${res.status}.`, res.status);
  }
  return (await res.json()) as T;
}

const expiresAt = (sec?: number) => new Date(Date.now() + Math.max(60, (sec ?? 21_600) - 300) * 1000).toISOString();

/** Grava a conexão nova (depois do login). Uma conta do ML só fica ligada a uma conta da Domu. */
export async function saveConnection(db: SupabaseClient, accountId: string, t: TokenResponse): Promise<{ ok: true; nickname: string } | { ok: false; error: string }> {
  const me = await mlGet<{ id: number; nickname?: string }>('/users/me', t.access_token);
  const { data: other } = await db
    .from('seller_connections')
    .select('account_id')
    .eq('provider', ML_PROVIDER)
    .eq('seller_id', me.id)
    .neq('account_id', accountId)
    .maybeSingle<{ account_id: string }>();
  if (other) return { ok: false, error: 'Essa conta do Mercado Livre já está ligada a outra conta da Domu Sales.' };
  const { error } = await db.from('seller_connections').upsert(
    {
      account_id: accountId,
      provider: ML_PROVIDER,
      seller_id: me.id,
      nickname: me.nickname?.slice(0, 120) ?? null,
      access_token: seal(t.access_token),
      refresh_token: t.refresh_token ? seal(t.refresh_token) : null,
      expires_at: expiresAt(t.expires_in),
      status: 'CONNECTED',
      last_error: null,
    },
    { onConflict: 'account_id,provider' },
  );
  if (error) return { ok: false, error: 'Não deu para salvar a conexão. Tente de novo.' };
  return { ok: true, nickname: me.nickname ?? String(me.id) };
}

type ConnectionRow = { seller_id: number; access_token: string; refresh_token: string | null; expires_at: string; status: string };

/** Token válido da conta (renova se estiver para vencer). Sem conexão ou com conexão recusada: null. */
export async function sellerToken(db: SupabaseClient, accountId: string): Promise<{ token: string; sellerId: number } | null> {
  const { data } = await db
    .from('seller_connections')
    .select('seller_id, access_token, refresh_token, expires_at, status')
    .eq('account_id', accountId)
    .eq('provider', ML_PROVIDER)
    .maybeSingle<ConnectionRow>();
  if (!data || data.status !== 'CONNECTED') return null;
  if (new Date(data.expires_at).getTime() > Date.now()) return { token: open(data.access_token), sellerId: Number(data.seller_id) };
  if (!data.refresh_token) {
    await markError(db, accountId, 'A conexão com o Mercado Livre venceu. Conecte de novo.');
    return null;
  }
  try {
    const t = await tokenRequest({ grant_type: 'refresh_token', refresh_token: open(data.refresh_token) });
    await db
      .from('seller_connections')
      .update({
        access_token: seal(t.access_token),
        refresh_token: t.refresh_token ? seal(t.refresh_token) : data.refresh_token,
        expires_at: expiresAt(t.expires_in),
      })
      .eq('account_id', accountId)
      .eq('provider', ML_PROVIDER);
    return { token: t.access_token, sellerId: Number(data.seller_id) };
  } catch (e) {
    // 400/401: a pessoa tirou a permissão no ML ou o refresh token venceu (6 meses sem uso).
    if (e instanceof MlApiError && (e.status === 400 || e.status === 401)) await markError(db, accountId, 'O Mercado Livre pediu para conectar de novo.');
    return null;
  }
}

export async function markError(db: SupabaseClient, accountId: string, message: string) {
  await db
    .from('seller_connections')
    .update({ status: 'ERROR', last_error: message.slice(0, 300) })
    .eq('account_id', accountId)
    .eq('provider', ML_PROVIDER);
}
