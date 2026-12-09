'use server';

import { createHash, randomBytes } from 'node:crypto';
import { headers } from 'next/headers';
import { redirect } from 'next/navigation';
import { after } from 'next/server';
import { supabaseAdmin } from '@/lib/supabase';
import { logAccess } from '@/lib/audit/log';
import { sendEmail } from '@/lib/email/send';
import { passwordChangedEmail, resetEmail } from '@/lib/email/templates';
import { hashPassword } from './password';
import { checkEmail, checkNewPassword, normalizeEmail } from './rules';

const sha256 = (v: string) => createHash('sha256').update(v).digest('hex');
const RESET_MINUTES = 60;
const MAX_PER_HOUR = 3;

export type ForgotState = { sent?: boolean; error?: string; email?: string };
export type ResetState = { error?: string; fieldError?: string };

async function appUrl() {
  const env = process.env.NEXT_PUBLIC_APP_URL?.replace(/\/$/, '');
  if (env) return env;
  const h = await headers();
  return `${h.get('x-forwarded-proto') ?? 'https'}://${h.get('host')}`;
}

/**
 * "Esqueci minha senha": manda o link por e-mail. A resposta é sempre a mesma, exista a conta
 * ou não (não revela quem tem cadastro). No máximo 3 pedidos por hora para cada conta.
 */
export async function requestResetAction(_prev: ForgotState, data: FormData): Promise<ForgotState> {
  const email = normalizeEmail(String(data.get('email') ?? ''));
  const bad = checkEmail(email);
  if (bad) return { error: bad, email };

  const db = supabaseAdmin();
  if (!db) return { sent: true, email };

  const { data: account } = await db.from('accounts').select('id, name').eq('email', email).maybeSingle<{ id: string; name: string }>();
  if (account) {
    await logAccess('pediu_senha_nova', { accountId: account.id, email });
    const since = new Date(Date.now() - 3600_000).toISOString();
    const { count } = await db.from('password_resets').select('token_hash', { count: 'exact', head: true }).eq('account_id', account.id).gte('created_at', since);
    if ((count ?? 0) < MAX_PER_HOUR) {
      const token = randomBytes(32).toString('base64url');
      const { error } = await db.from('password_resets').insert({
        token_hash: sha256(token),
        account_id: account.id,
        expires_at: new Date(Date.now() + RESET_MINUTES * 60_000).toISOString(),
      });
      if (!error) {
        const link = `${await appUrl()}/redefinir-senha?token=${token}`;
        const msg = resetEmail(account.name, link);
        after(() => sendEmail({ to: email, ...msg }));
      }
    }
  }
  return { sent: true, email };
}

/** Confere se o token do link ainda vale (para a página mostrar o formulário ou o aviso). */
export async function checkResetToken(token: string): Promise<'ok' | 'invalid'> {
  if (!/^[\w-]{40,60}$/.test(token)) return 'invalid';
  const db = supabaseAdmin();
  if (!db) return 'ok';
  const { data } = await db.from('password_resets').select('expires_at, used_at').eq('token_hash', sha256(token)).maybeSingle<{ expires_at: string; used_at: string | null }>();
  if (!data || data.used_at || new Date(data.expires_at) < new Date()) return 'invalid';
  return 'ok';
}

/**
 * Grava a senha nova. Depois: libera a conta se estava travada, apaga todos os pedidos de troca,
 * desconecta todos os aparelhos e avisa por e-mail. A pessoa entra de novo com a senha nova.
 */
export async function resetPasswordAction(_prev: ResetState, data: FormData): Promise<ResetState> {
  const token = String(data.get('token') ?? '');
  const password = String(data.get('password') ?? '');
  const confirm = String(data.get('confirm') ?? '');

  const db = supabaseAdmin();
  if (!db) redirect('/entrar?senha=ok');
  if (!/^[\w-]{40,60}$/.test(token)) return { error: 'Link inválido. Peça um novo.' };

  const { data: reset } = await db.from('password_resets').select('account_id, expires_at, used_at, accounts(email, name)').eq('token_hash', sha256(token)).maybeSingle();
  if (!reset || reset.used_at || new Date(reset.expires_at) < new Date()) return { error: 'Esse link venceu ou já foi usado. Peça um novo.' };
  const acc = (Array.isArray(reset.accounts) ? reset.accounts[0] : reset.accounts) as { email: string; name: string } | null;
  if (!acc) return { error: 'Conta não encontrada.' };

  const weak = checkNewPassword(password, acc.email);
  if (weak) return { fieldError: weak };
  if (password !== confirm) return { fieldError: 'As duas senhas não são iguais.' };

  // Marca o token como usado antes de trocar: um segundo envio do mesmo link não passa.
  const { data: claimed } = await db.from('password_resets').update({ used_at: new Date().toISOString() }).eq('token_hash', sha256(token)).is('used_at', null).select('token_hash');
  if (!claimed?.length) return { error: 'Esse link já foi usado. Peça um novo.' };

  const { error } = await db
    .from('accounts')
    .update({ password_hash: await hashPassword(password), failed_logins: 0, locked_until: null })
    .eq('id', reset.account_id);
  if (error) return { error: 'Não conseguimos salvar a senha agora. Tente de novo.' };

  await db.from('password_resets').delete().eq('account_id', reset.account_id).neq('token_hash', sha256(token));
  await db.from('sessions').delete().eq('account_id', reset.account_id);
  await logAccess('senha_redefinida', { accountId: reset.account_id, email: acc.email });
  const msg = passwordChangedEmail(acc.name);
  after(() => sendEmail({ to: acc.email, ...msg }));

  redirect(`/entrar?senha=ok&email=${encodeURIComponent(acc.email)}`);
}
