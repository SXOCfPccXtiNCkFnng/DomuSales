'use server';

import { revalidatePath } from 'next/cache';
import { redirect } from 'next/navigation';
import { cookies } from 'next/headers';
import { supabaseAdmin } from '@/lib/supabase';
import { logAccess } from '@/lib/audit/log';
import { currentAccount, currentTokenHash, endSession } from '@/lib/auth/session';
import { hashPassword, verifyPassword } from '@/lib/auth/password';
import { checkEmail, checkName, checkNewPassword, normalizeEmail, parsePlan, SESSION_COOKIE, type Plan } from '@/lib/auth/rules';
import { planById, storesLabel } from '@/lib/plans';
import { checkWhatsapp, normalizeWhatsapp } from '@/lib/store/rules';
import { DELETE_WORD, readPreferences, type Preferences } from './rules';
import { billingEnabled, cancelSubscription } from '@/lib/billing/asaas';
import { billingAccess, getSubscription } from '@/lib/billing/access';
import { changeSubscriptionPlan } from '@/lib/billing/plan-change';

/**
 * Configurações da conta. Sem banco (demonstração), confere as regras e responde
 * sem gravar nada, para a tela mostrar o comportamento de verdade.
 */

export type Result = { ok: true; message: string; demo?: boolean } | { ok: false; errors: Record<string, string> };

const DEMO_OK = (message: string): Result => ({ ok: true, message: `${message} (demonstração: nada foi gravado)`, demo: true });

async function ctx() {
  const db = supabaseAdmin();
  if (!db) return { demo: true as const };
  const account = await currentAccount();
  if (!account) return { demo: false as const, error: { ok: false, errors: { form: 'Sua sessão terminou. Entre de novo.' } } as Result };
  return { demo: false as const, db, account };
}

async function passwordMatches(accountId: string, password: string) {
  const db = supabaseAdmin()!;
  const { data } = await db.from('accounts').select('password_hash').eq('id', accountId).maybeSingle<{ password_hash: string }>();
  return Boolean(data && (await verifyPassword(password, data.password_hash)));
}

/** Nome e WhatsApp de contato. */
export async function updateProfileAction(input: { name: string; phone: string }): Promise<Result> {
  const name = String(input?.name ?? '').trim();
  const phone = String(input?.phone ?? '').trim();
  const errors: Record<string, string> = {};
  const n = checkName(name);
  if (n) errors.name = n;
  const p = checkWhatsapp(phone, false);
  if (p) errors.phone = p;
  if (Object.keys(errors).length) return { ok: false, errors };
  const c = await ctx();
  if (c.demo) return DEMO_OK('Perfil conferido');
  if ('error' in c) return c.error!;
  const { error } = await c.db
    .from('accounts')
    .update({ name, phone: phone ? normalizeWhatsapp(phone) : null })
    .eq('id', c.account.id);
  return error ? { ok: false, errors: { form: 'Não deu para salvar. Tente de novo.' } } : { ok: true, message: 'Perfil salvo.' };
}

/** Trocar o e-mail de entrar (pede a senha atual). */
export async function changeEmailAction(input: { email: string; password: string }): Promise<Result> {
  const email = normalizeEmail(String(input?.email ?? ''));
  const password = String(input?.password ?? '');
  const e = checkEmail(email);
  if (e) return { ok: false, errors: { email: e } };
  if (!password) return { ok: false, errors: { password: 'Digite sua senha atual.' } };
  const c = await ctx();
  if (c.demo) return DEMO_OK('E-mail conferido');
  if ('error' in c) return c.error!;
  if (email === c.account.email) return { ok: false, errors: { email: 'Esse já é o seu e-mail.' } };
  if (!(await passwordMatches(c.account.id, password))) return { ok: false, errors: { password: 'Senha incorreta.' } };
  const { data: taken } = await c.db.from('accounts').select('id').eq('email', email).maybeSingle();
  if (taken) return { ok: false, errors: { email: 'Esse e-mail já tem uma conta.' } };
  const { error } = await c.db.from('accounts').update({ email }).eq('id', c.account.id);
  if (!error) await logAccess('email_trocado', { accountId: c.account.id, email: `${c.account.email} -> ${email}` });
  return error ? { ok: false, errors: { form: 'Não deu para trocar o e-mail. Tente de novo.' } } : { ok: true, message: 'E-mail trocado. Use o novo para entrar.' };
}

/** Trocar a senha. Fecha as sessões dos outros aparelhos (quem tinha a senha antiga sai). */
export async function changePasswordAction(input: { current: string; next: string; confirm: string }): Promise<Result> {
  const current = String(input?.current ?? '');
  const next = String(input?.next ?? '');
  const confirm = String(input?.confirm ?? '');
  const errors: Record<string, string> = {};
  if (!current) errors.current = 'Digite sua senha atual.';
  const c0 = await ctx();
  const email = !c0.demo && !('error' in c0) ? c0.account.email : '';
  const bad = checkNewPassword(next, email);
  if (bad) errors.next = bad;
  else if (next === current) errors.next = 'A senha nova precisa ser diferente da atual.';
  if (!errors.next && confirm !== next) errors.confirm = 'As duas senhas não estão iguais.';
  if (Object.keys(errors).length) return { ok: false, errors };
  if (c0.demo) return DEMO_OK('Senha nova conferida');
  if ('error' in c0) return c0.error!;
  if (!(await passwordMatches(c0.account.id, current))) return { ok: false, errors: { current: 'Senha atual incorreta.' } };
  const { error } = await c0.db
    .from('accounts')
    .update({ password_hash: await hashPassword(next), failed_logins: 0, locked_until: null })
    .eq('id', c0.account.id);
  if (error) return { ok: false, errors: { form: 'Não deu para trocar a senha. Tente de novo.' } };
  const mine = await currentTokenHash();
  if (mine) await c0.db.from('sessions').delete().eq('account_id', c0.account.id).neq('token_hash', mine);
  await logAccess('senha_trocada', { accountId: c0.account.id, email: c0.account.email });
  return { ok: true, message: 'Senha trocada. Os outros aparelhos precisam entrar de novo.' };
}

/** Sair de todos os outros aparelhos. */
export async function endOtherSessionsAction(): Promise<Result> {
  const c = await ctx();
  if (c.demo) return DEMO_OK('Aparelhos desconectados');
  if ('error' in c) return c.error!;
  const mine = await currentTokenHash();
  if (!mine) return { ok: false, errors: { form: 'Sua sessão terminou. Entre de novo.' } };
  await c.db.from('sessions').delete().eq('account_id', c.account.id).neq('token_hash', mine);
  await logAccess('saiu_outros_aparelhos', { accountId: c.account.id, email: c.account.email });
  return { ok: true, message: 'Pronto: só este aparelho continua conectado.' };
}

/** Avisos que a pessoa quer receber. */
export async function savePreferencesAction(input: Preferences): Promise<Result> {
  const prefs = readPreferences(input);
  const c = await ctx();
  if (c.demo) return DEMO_OK('Avisos salvos');
  if ('error' in c) return c.error!;
  const { error } = await c.db.from('accounts').update({ preferences: prefs }).eq('id', c.account.id);
  return error ? { ok: false, errors: { form: 'Não deu para salvar. Tente de novo.' } } : { ok: true, message: 'Avisos salvos.' };
}

/** Baixar meus dados (LGPD): conta, lojas e produtos, em JSON. Sem senha nem sessões. */
export async function exportDataAction(): Promise<{ ok: true; json: string } | { ok: false; message: string }> {
  const c = await ctx();
  if (c.demo) return { ok: true, json: JSON.stringify({ aviso: 'Modo demonstração: dados de exemplo.', conta: { nome: 'Demonstração' }, lojas: [] }, null, 2) };
  if ('error' in c) return { ok: false, message: 'Sua sessão terminou. Entre de novo.' };
  const [{ data: account }, { data: stores }, { data: products }, { data: ml }, { data: videos }] = await Promise.all([
    c.db.from('accounts').select('name, email, phone, plan, created_at, preferences').eq('id', c.account.id).maybeSingle(),
    c.db.from('stores').select('slug, name, tagline, headline, about, highlights, color, whatsapp, published, created_at').eq('account_id', c.account.id),
    c.db.from('products').select('title, channel, price, category, affiliate_url, image_url, created_at').eq('account_id', c.account.id),
    // Conexão com a loja do ML, sem os tokens.
    c.db.from('seller_connections').select('provider, seller_id, nickname, status, last_sync_at, created_at').eq('account_id', c.account.id),
    c.db.from('ai_videos').select('product_title, style, duration, script, caption, status, created_at').eq('account_id', c.account.id),
  ]);
  return {
    ok: true,
    json: JSON.stringify(
      { exportado_em: new Date().toISOString(), conta: account, lojas: stores ?? [], produtos: products ?? [], conexoes_de_vendedor: ml ?? [], videos_com_ia: videos ?? [] },
      null,
      2,
    ),
  };
}

/** Excluir a conta e tudo dela (lojas, produtos, sessões). Pede a senha e a palavra EXCLUIR. */
export async function deleteAccountAction(input: { password: string; confirm: string }): Promise<Result> {
  const password = String(input?.password ?? '');
  const confirm = String(input?.confirm ?? '')
    .trim()
    .toUpperCase();
  const errors: Record<string, string> = {};
  if (confirm !== DELETE_WORD) errors.confirm = `Digite ${DELETE_WORD} para confirmar.`;
  if (!password) errors.password = 'Digite sua senha.';
  if (Object.keys(errors).length) return { ok: false, errors };
  const c = await ctx();
  if (c.demo) return DEMO_OK('Exclusão conferida');
  if ('error' in c) return c.error!;
  if (!(await passwordMatches(c.account.id, password))) return { ok: false, errors: { password: 'Senha incorreta.' } };
  // Para a cobrança no Asaas antes de apagar (senão a assinatura continuaria cobrando).
  if (billingEnabled()) {
    const sub = await getSubscription(c.db, c.account.id);
    if (sub?.asaas_subscription_id && sub.status !== 'CANCELED') {
      try {
        await cancelSubscription(sub.asaas_subscription_id);
      } catch {
        return { ok: false, errors: { form: 'Não deu para cancelar a assinatura agora. Tente de novo em instantes.' } };
      }
    }
  }
  // Fotos enviadas (Storage) não apagam junto com o banco: remove a pasta da conta.
  const { data: files } = await c.db.storage.from('lojas').list(c.account.id, { limit: 1000 });
  if (files?.length) await c.db.storage.from('lojas').remove(files.map((f) => `${c.account.id}/${f.name}`));
  // Vídeos com IA (bucket privado).
  const { data: videos } = await c.db.storage.from('videos').list(c.account.id, { limit: 1000 });
  if (videos?.length) await c.db.storage.from('videos').remove(videos.map((f) => `${c.account.id}/${f.name}`));
  // As tabelas ligadas à conta apagam junto (ON DELETE CASCADE).
  const { error } = await c.db.from('accounts').delete().eq('id', c.account.id);
  if (error) return { ok: false, errors: { form: 'Não deu para excluir agora. Tente de novo.' } };
  await logAccess('conta_excluida', { accountId: c.account.id, email: c.account.email });
  (await cookies()).delete(SESSION_COOKIE);
  redirect('/?conta=excluida');
}

/**
 * Troca o plano da conta. O pagamento Asaas entra depois: por agora só libera
 * os limites. Não dá para voltar ao Essencial se a pessoa já tem mais lojas do
 * que o Essencial permite.
 */
export async function changePlanAction(input: { plan: string }): Promise<Result> {
  const plan = parsePlan(input?.plan) as Plan;
  const c = await ctx();
  if (c.demo) return DEMO_OK(`Plano ${planById(plan).name} conferido`);
  if ('error' in c) return c.error!;
  if (plan === c.account.plan) return { ok: true, message: 'Esse já é o seu plano.' };

  const next = planById(plan);
  const { count } = await c.db.from('stores').select('id', { count: 'exact', head: true }).eq('account_id', c.account.id);
  if ((count ?? 0) > next.stores) {
    return {
      ok: false,
      errors: {
        form: `Você tem ${storesLabel(count ?? 0)}. O plano ${next.name} libera só ${storesLabel(next.stores)}. Apague ou deixe só ${next.stores} antes de mudar.`,
      },
    };
  }

  // Cobrança ligada: muda o valor da assinatura no Asaas (vale a partir da próxima cobrança).
  if (billingEnabled()) {
    const access = await billingAccess(c.account);
    const sub = access.sub;
    if (sub && sub.asaas_subscription_id && sub.status !== 'CANCELED') {
      const err = await changeSubscriptionPlan(sub, plan);
      if (err) return { ok: false, errors: { form: err } };
    } else if (access.ok && sub?.status === 'FREE') {
      // Meses grátis: troca o plano se o cupom aceitar o plano novo.
      const { data: coupon } = sub.coupon_code ? await c.db.from('coupons').select('plan').eq('code', sub.coupon_code).maybeSingle<{ plan: string | null }>() : { data: null };
      if (coupon?.plan && coupon.plan !== plan) return { ok: false, errors: { form: `Seu cupom grátis vale só para o plano ${planById(coupon.plan as Plan).name}.` } };
      await c.db.from('subscriptions').update({ plan, updated_at: new Date().toISOString() }).eq('account_id', c.account.id);
    } else if (access.ok && access.sub === null) {
      // Conta liberada sem cobrança (admin ou parceiro): só troca o plano.
    } else {
      return { ok: false, errors: { form: 'Para mudar de plano, assine primeiro em Configurações → Plano.' } };
    }
  }

  const { error } = await c.db.from('accounts').update({ plan, plan_chosen_at: new Date().toISOString() }).eq('id', c.account.id);
  if (error) return { ok: false, errors: { form: 'Não deu para trocar o plano agora. Tente de novo.' } };
  revalidatePath('/painel', 'layout');
  revalidatePath('/painel/configuracoes');
  revalidatePath('/painel/lojas');
  return { ok: true, message: `Pronto: você está no plano ${next.name}.` };
}

/** Sair (botão da tela de configurações). */
export async function signOutAction() {
  const me = await currentAccount();
  if (me) await logAccess('saiu', { accountId: me.id, email: me.email });
  await endSession();
  redirect('/entrar');
}
