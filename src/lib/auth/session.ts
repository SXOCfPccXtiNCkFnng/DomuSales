import { createHash, randomBytes } from 'node:crypto';
import { cookies, headers } from 'next/headers';
import { supabaseAdmin } from '@/lib/supabase';
import { SESSION_COOKIE, SESSION_DAYS, type Plan } from './rules';

export type Account = { id: string; name: string; email: string; plan: Plan };

const sha256 = (v: string) => createHash('sha256').update(v).digest('hex');

/** O login de verdade só liga quando o Supabase está configurado; antes disso, modo demonstração. */
export const authEnabled = () => supabaseAdmin() !== null;

/** Abre uma sessão nova e grava o cookie (httpOnly: o JavaScript da página não lê). */
export async function startSession(accountId: string) {
  const db = supabaseAdmin();
  if (!db) return;
  const token = randomBytes(32).toString('base64url');
  const expires = new Date(Date.now() + SESSION_DAYS * 864e5);
  const ua = (await headers()).get('user-agent')?.slice(0, 300) ?? null;
  const { error } = await db.from('sessions').insert({ token_hash: sha256(token), account_id: accountId, user_agent: ua, expires_at: expires.toISOString() });
  if (error) throw new Error('Não foi possível abrir a sessão.');
  (await cookies()).set(SESSION_COOKIE, token, {
    httpOnly: true,
    secure: process.env.NODE_ENV === 'production',
    sameSite: 'lax',
    path: '/',
    expires,
  });
}

/** Conta da sessão atual, ou null (sem cookie, sessão vencida ou apagada). */
export async function currentAccount(): Promise<Account | null> {
  const db = supabaseAdmin();
  if (!db) return null;
  const token = (await cookies()).get(SESSION_COOKIE)?.value;
  if (!token) return null;
  const { data } = await db
    .from('sessions')
    .select('expires_at, accounts(id, name, email, plan)')
    .eq('token_hash', sha256(token))
    .maybeSingle();
  if (!data || new Date(data.expires_at) < new Date()) return null;
  const acc = (Array.isArray(data.accounts) ? data.accounts[0] : data.accounts) as Account | null;
  return acc ?? null;
}

/** Fecha a sessão atual: apaga no banco e o cookie. */
export async function endSession() {
  const jar = await cookies();
  const token = jar.get(SESSION_COOKIE)?.value;
  const db = supabaseAdmin();
  if (token && db) await db.from('sessions').delete().eq('token_hash', sha256(token));
  jar.delete(SESSION_COOKIE);
}

/** Hash do token da sessão atual (para marcar "este aparelho" e não fechar a própria sessão). */
export async function currentTokenHash(): Promise<string | null> {
  const token = (await cookies()).get(SESSION_COOKIE)?.value;
  return token ? sha256(token) : null;
}
