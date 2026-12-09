'use server';

import { redirect } from 'next/navigation';
import { after } from 'next/server';
import { sendEmail } from '@/lib/email/send';
import { welcomeEmail } from '@/lib/email/templates';
import { supabaseAdmin } from '@/lib/supabase';
import { logAccess } from '@/lib/audit/log';
import { DUMMY_HASH, hashPassword, verifyPassword } from './password';
import { currentAccount, demoPlanChosen, endSession, startSession } from './session';
import { LOCK_MINUTES, MAX_FAILED_LOGINS, checkEmail, checkName, checkNewPassword, normalizeEmail, parsePlan, safeNext, type AuthState } from './rules';

const field = (data: FormData, name: string) => String(data.get(name) ?? '');

/**
 * Criar conta. Regras: nome de 2 a 120 caracteres, e-mail válido e ainda não usado,
 * senha de 8 a 72 caracteres com letra e número (diferente do e-mail) e aceite dos termos.
 * Deu certo: manda para o login com aviso de sucesso (ainda não abre a sessão).
 * O plano fica pendente: a pessoa escolhe depois de entrar.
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
  if (!db) redirect(`/entrar?cadastro=ok&email=${encodeURIComponent(email)}`);

  const { data: created, error } = await db
    .from('accounts')
    .insert({
      name,
      email,
      password_hash: await hashPassword(password),
      // Preferência vinda da página inicial; a escolha de verdade é na tela pós-login
      // (plan_chosen_at fica null até /escolher-plano).
      plan: parsePlan(data.get('plan')),
      terms_accepted_at: new Date().toISOString(),
    })
    .select('id')
    .single();

  if (error?.code === '23505') return { errors: { email: 'Já existe uma conta com esse e-mail. Entre ou use outro e-mail.' }, values };
  if (error || !created) return { errors: { form: 'Não conseguimos criar sua conta agora. Tente de novo em instantes.' }, values };

  await logAccess('cadastro', { accountId: created.id, email });

  // E-mail de boas-vindas depois de responder (o cadastro não espera o envio).
  after(async () => {
    const sent = await sendEmail({ to: email, ...welcomeEmail(name) });
    if (sent.ok) await db.from('accounts').update({ welcome_sent_at: new Date().toISOString() }).eq('id', created.id);
  });

  redirect(`/entrar?cadastro=ok&email=${encodeURIComponent(email)}`);
}

/**
 * Entrar. A mensagem de erro é a mesma para e-mail que não existe e senha errada.
 * Depois de 5 senhas erradas seguidas, a conta fica bloqueada por 15 minutos.
 * Conta nova (sem plano escolhido) vai para /escolher-plano antes do painel.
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
  if (!db) {
    // Demonstração: se ainda não escolheu plano neste navegador, mostra a tela.
    if (!(await demoPlanChosen())) redirect('/escolher-plano');
    redirect(next);
  }

  const { data: account } = await db.from('accounts').select('id, password_hash, failed_logins, locked_until, plan_chosen_at').eq('email', email).maybeSingle();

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
      await logAccess('senha_errada', { accountId: account.id, email });
      if (lock) return { errors: { form: `Muitas tentativas com senha errada. Por segurança, espere ${LOCK_MINUTES} min.` }, values };
    }
    return { errors: { form: 'E-mail ou senha incorretos.' }, values };
  }

  await db.from('accounts').update({ failed_logins: 0, locked_until: null, last_login_at: new Date().toISOString() }).eq('id', account.id);
  await startSession(account.id);
  await logAccess('entrou', { accountId: account.id, email });
  if (!account.plan_chosen_at) redirect('/escolher-plano');
  redirect(next);
}

/** Sair: fecha a sessão e volta para a tela de entrar. */
export async function logoutAction() {
  const me = await currentAccount();
  if (me) await logAccess('saiu', { accountId: me.id, email: me.email });
  await endSession();
  redirect('/entrar');
}
