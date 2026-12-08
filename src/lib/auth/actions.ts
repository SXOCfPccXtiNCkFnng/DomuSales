'use server';

import { redirect } from 'next/navigation';
import { supabaseAdmin } from '@/lib/supabase';
import { DUMMY_HASH, hashPassword, verifyPassword } from './password';
import { endSession, startSession } from './session';
import {
  LOCK_MINUTES,
  MAX_FAILED_LOGINS,
  checkEmail,
  checkName,
  checkNewPassword,
  normalizeEmail,
  parsePlan,
  safeNext,
  type AuthState,
} from './rules';

const field = (data: FormData, name: string) => String(data.get(name) ?? '');

/**
 * Criar conta. Regras: nome de 2 a 120 caracteres, e-mail válido e ainda não usado,
 * senha de 8 a 72 caracteres com letra e número (diferente do e-mail) e aceite dos termos.
 * Deu certo: abre a sessão e leva ao painel.
 */
export async function signupAction(_prev: AuthState, data: FormData): Promise<AuthState> {
  const name = field(data, 'name').trim();
  const email = normalizeEmail(field(data, 'email'));
  const password = field(data, 'password');
  const values = { name, email };

  const errors: AuthState['errors'] = {};
  const nameError = checkName(name);
  const emailError = checkEmail(email);
  const passwordError = checkNewPassword(password, email);
  if (nameError) errors.name = nameError;
  if (emailError) errors.email = emailError;
  if (passwordError) errors.password = passwordError;
  if (data.get('terms') !== 'on') errors.terms = 'Para criar a conta, aceite os termos.';
  if (Object.keys(errors).length) return { errors, values };

  const db = supabaseAdmin();
  if (!db) redirect('/painel'); // modo demonstração

  const { data: created, error } = await db
    .from('accounts')
    .insert({
      name,
      email,
      password_hash: await hashPassword(password),
      plan: parsePlan(data.get('plan')),
      terms_accepted_at: new Date().toISOString(),
      last_login_at: new Date().toISOString(),
    })
    .select('id')
    .single();

  if (error?.code === '23505') return { errors: { email: 'Já existe uma conta com esse e-mail. Entre ou use outro e-mail.' }, values };
  if (error || !created) return { errors: { form: 'Não conseguimos criar sua conta agora. Tente de novo em instantes.' }, values };

  await startSession(created.id);
  redirect('/painel');
}

/**
 * Entrar. A mensagem de erro é a mesma para e-mail que não existe e senha errada.
 * Depois de 5 senhas erradas seguidas, a conta fica bloqueada por 15 minutos.
 */
export async function loginAction(_prev: AuthState, data: FormData): Promise<AuthState> {
  const email = normalizeEmail(field(data, 'email'));
  const password = field(data, 'password');
  const next = safeNext(data.get('next'));
  const values = { email };

  const errors: AuthState['errors'] = {};
  const emailError = checkEmail(email);
  if (emailError) errors.email = emailError;
  if (!password) errors.password = 'Informe sua senha.';
  if (Object.keys(errors).length) return { errors, values };

  const db = supabaseAdmin();
  if (!db) redirect(next); // modo demonstração

  const { data: account } = await db
    .from('accounts')
    .select('id, password_hash, failed_logins, locked_until')
    .eq('email', email)
    .maybeSingle();

  const lockedUntil = account?.locked_until ? new Date(account.locked_until) : null;
  if (lockedUntil && lockedUntil > new Date()) {
    const minutes = Math.max(1, Math.ceil((lockedUntil.getTime() - Date.now()) / 60000));
    return { errors: { form: `Muitas tentativas com senha errada. Tente de novo em ${minutes} min.` }, values };
  }

  const ok = await verifyPassword(password, account?.password_hash ?? DUMMY_HASH);
  if (!account || !ok) {
    if (account) {
      const failed = (account.failed_logins ?? 0) + 1;
      const lock = failed >= MAX_FAILED_LOGINS;
      await db
        .from('accounts')
        .update({ failed_logins: lock ? 0 : failed, locked_until: lock ? new Date(Date.now() + LOCK_MINUTES * 60000).toISOString() : null })
        .eq('id', account.id);
      if (lock) return { errors: { form: `Muitas tentativas com senha errada. Por segurança, espere ${LOCK_MINUTES} min.` }, values };
    }
    return { errors: { form: 'E-mail ou senha incorretos.' }, values };
  }

  await db.from('accounts').update({ failed_logins: 0, locked_until: null, last_login_at: new Date().toISOString() }).eq('id', account.id);
  await startSession(account.id);
  redirect(next);
}

/** Sair: fecha a sessão e volta para a tela de entrar. */
export async function logoutAction() {
  await endSession();
  redirect('/entrar');
}
