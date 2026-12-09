'use server';

import { revalidatePath } from 'next/cache';
import { currentTokenHash } from '@/lib/auth/session';
import { adminOrNull } from './guard';

export type InternoResult = { ok: true; message: string } | { ok: false; error: string };

const NO_ACCESS: InternoResult = { ok: false, error: 'Sem acesso.' };
const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

function done(message: string): InternoResult {
  revalidatePath('/interno', 'layout');
  return { ok: true, message };
}

/** Troca o plano de uma conta (cortesia, teste ou correção; a cobrança ainda não existe). */
export async function setPlanAction(accountId: string, plan: string): Promise<InternoResult> {
  const gate = await adminOrNull();
  if (!gate) return NO_ACCESS;
  if (!UUID.test(accountId) || (plan !== 'ESSENCIAL' && plan !== 'PRO')) return { ok: false, error: 'Dados inválidos.' };
  const { data, error } = await gate.db.from('accounts').update({ plan }).eq('id', accountId).select('name').maybeSingle();
  if (error || !data) return { ok: false, error: 'Não foi possível trocar o plano.' };
  return done(`${data.name} agora está no plano ${plan === 'PRO' ? 'Pro' : 'Essencial'}.`);
}

/** Isenta (ou volta a cobrar) uma conta: parceiro, teste ou cortesia usa o painel sem assinar. */
export async function setBillingExemptAction(accountId: string, exempt: boolean): Promise<InternoResult> {
  const gate = await adminOrNull();
  if (!gate) return NO_ACCESS;
  if (!UUID.test(accountId)) return { ok: false, error: 'Dados inválidos.' };
  const patch: Record<string, unknown> = { billing_exempt: exempt };
  if (exempt) patch.plan_chosen_at = new Date().toISOString();
  const { data, error } = await gate.db.from('accounts').update(patch).eq('id', accountId).select('name').maybeSingle();
  if (error || !data) return { ok: false, error: 'Não foi possível mudar. A migração 0010 já rodou?' };
  return done(exempt ? `${data.name} agora usa o painel sem pagar.` : `${data.name} volta a precisar da assinatura.`);
}

/** Libera uma conta travada por erros de senha. */
export async function unlockAccountAction(accountId: string): Promise<InternoResult> {
  const gate = await adminOrNull();
  if (!gate) return NO_ACCESS;
  if (!UUID.test(accountId)) return { ok: false, error: 'Dados inválidos.' };
  const { error } = await gate.db.from('accounts').update({ failed_logins: 0, locked_until: null }).eq('id', accountId);
  if (error) return { ok: false, error: 'Não foi possível liberar a conta.' };
  return done('Conta liberada. A pessoa já pode entrar de novo.');
}

/** Desconecta todos os aparelhos de uma conta (na sua própria conta, mantém este aparelho). */
export async function endSessionsAction(accountId: string): Promise<InternoResult> {
  const gate = await adminOrNull();
  if (!gate) return NO_ACCESS;
  if (!UUID.test(accountId)) return { ok: false, error: 'Dados inválidos.' };
  let q = gate.db.from('sessions').delete().eq('account_id', accountId);
  if (accountId === gate.account.id) {
    const mine = await currentTokenHash();
    if (mine) q = q.neq('token_hash', mine);
  }
  const { error } = await q;
  if (error) return { ok: false, error: 'Não foi possível desconectar.' };
  return done('Aparelhos desconectados. A pessoa vai precisar entrar de novo.');
}

/** Tira uma loja do ar (ou coloca de volta), por exemplo por conteúdo que fere os termos. */
export async function setStorePublishedAdminAction(storeId: string, published: boolean): Promise<InternoResult> {
  const gate = await adminOrNull();
  if (!gate) return NO_ACCESS;
  if (!UUID.test(storeId)) return { ok: false, error: 'Dados inválidos.' };
  const { data, error } = await gate.db.from('stores').update({ published, updated_at: new Date().toISOString() }).eq('id', storeId).select('slug, name').maybeSingle();
  if (error || !data) return { ok: false, error: 'Não foi possível mudar a loja.' };
  revalidatePath(`/${data.slug}`);
  return done(published ? `${data.name} voltou para o ar.` : `${data.name} saiu do ar.`);
}

/** Apaga as sessões vencidas (limpeza; não desconecta ninguém). */
export async function cleanExpiredSessionsAction(): Promise<InternoResult> {
  const gate = await adminOrNull();
  if (!gate) return NO_ACCESS;
  const { error, count } = await gate.db.from('sessions').delete({ count: 'exact' }).lt('expires_at', new Date().toISOString());
  if (error) return { ok: false, error: 'Não foi possível limpar.' };
  return done(count ? `${count} sessões vencidas apagadas.` : 'Nenhuma sessão vencida.');
}
