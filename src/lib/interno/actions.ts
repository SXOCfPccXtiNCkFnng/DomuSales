'use server';

import { revalidatePath } from 'next/cache';
import { currentTokenHash } from '@/lib/auth/session';
import { adminOrNull } from './guard';
import { PLANS } from '@/lib/plans';
import { COUPON_CODE_RE, MIN_CHARGE, couponLabel, discounted, normalizeCode } from '@/lib/billing/rules';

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

/* ---------- Cupons ---------- */

export type CouponInput = {
  code: string;
  kind: string;
  amount: string;
  months: string;
  plan: string;
  maxUses: string;
  expiresOn: string;
  note: string;
};

/** Cria um cupom de desconto da assinatura. */
export async function createCouponAction(input: CouponInput): Promise<InternoResult> {
  const gate = await adminOrNull();
  if (!gate) return NO_ACCESS;
  const code = normalizeCode(String(input?.code ?? ''));
  if (!COUPON_CODE_RE.test(code)) return { ok: false, error: 'O código precisa ter de 3 a 30 letras ou números (pode usar - e _).' };
  const kind = input?.kind === 'FIXED' ? 'FIXED' : input?.kind === 'FREE' ? 'FREE' : 'PERCENT';
  // Meses grátis não têm valor: a conta entra sem cobrança até o fim do período.
  const amount = kind === 'FREE' ? 0 : Number(String(input?.amount ?? '').replace(',', '.'));
  if (kind !== 'FREE' && (!Number.isFinite(amount) || amount <= 0)) return { ok: false, error: 'Informe o desconto.' };
  if (kind === 'PERCENT' && amount > 100) return { ok: false, error: 'O desconto em % vai até 100.' };
  const months = input?.months ? Math.trunc(Number(input.months)) : null;
  if (months !== null && (!Number.isFinite(months) || months < 1 || months > 36))
    return { ok: false, error: kind === 'FREE' ? 'Meses grátis: de 1 a 36 (ou "para sempre").' : 'Meses com desconto: de 1 a 36 (ou "todo mês").' };
  const plan = input?.plan === 'ESSENCIAL' || input?.plan === 'PRO' ? input.plan : null;
  const maxUses = input?.maxUses ? Math.trunc(Number(input.maxUses)) : null;
  if (maxUses !== null && (!Number.isFinite(maxUses) || maxUses < 1)) return { ok: false, error: 'Limite de usos: um número a partir de 1 (ou deixe vazio).' };
  const expiresOn = input?.expiresOn?.trim() || null;
  if (expiresOn && (!/^\d{4}-\d{2}-\d{2}$/.test(expiresOn) || expiresOn < new Date().toISOString().slice(0, 10)))
    return { ok: false, error: 'A validade precisa ser hoje ou depois.' };

  // O Asaas não cobra abaixo do mínimo: confere o valor final em cada plano que o cupom aceita.
  const plans = PLANS.filter((p) => !plan || p.id === plan);
  const tooLow = kind === 'FREE' ? undefined : plans.find((p) => discounted(p.price, { kind, amount }) < MIN_CHARGE);
  if (tooLow)
    return {
      ok: false,
      error: `No plano ${tooLow.name} a mensalidade ficaria abaixo de ${MIN_CHARGE.toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' })}, o mínimo do Asaas. Para liberar de graça, escolha o tipo "Meses grátis".`,
    };

  const { error } = await gate.db.from('coupons').insert({
    code,
    kind,
    amount: Math.round(amount * 100) / 100,
    months,
    plan,
    max_uses: maxUses,
    expires_on: expiresOn,
    note:
      String(input?.note ?? '')
        .trim()
        .slice(0, 120) || null,
  });
  if (error)
    return {
      ok: false,
      error:
        error.code === '23505'
          ? 'Já existe um cupom com esse código.'
          : error.code === '23514' && kind === 'FREE'
            ? 'Falta rodar a migração 0018_free_coupon.sql no Supabase para criar cupom de meses grátis.'
            : 'Não foi possível criar. A migração 0010 já rodou?',
    };
  return done(`Cupom ${code} criado: ${couponLabel({ kind, amount, months })}.`);
}

/** Pausa ou volta a liberar um cupom (quem já assinou com ele continua com o desconto). */
export async function setCouponActiveAction(code: string, active: boolean): Promise<InternoResult> {
  const gate = await adminOrNull();
  if (!gate) return NO_ACCESS;
  const { data, error } = await gate.db.from('coupons').update({ active }).eq('code', normalizeCode(code)).select('code').maybeSingle();
  if (error || !data) return { ok: false, error: 'Cupom não encontrado.' };
  return done(active ? `Cupom ${data.code} liberado de novo.` : `Cupom ${data.code} pausado. Quem já assinou com ele continua com o desconto.`);
}

/** Apaga um cupom que ninguém usou ainda. */
export async function deleteCouponAction(code: string): Promise<InternoResult> {
  const gate = await adminOrNull();
  if (!gate) return NO_ACCESS;
  const c = normalizeCode(code);
  const { count } = await gate.db.from('subscriptions').select('account_id', { count: 'exact', head: true }).eq('coupon_code', c);
  if ((count ?? 0) > 0) return { ok: false, error: 'Esse cupom já foi usado: pause em vez de apagar.' };
  const { error } = await gate.db.from('coupons').delete().eq('code', c);
  if (error) return { ok: false, error: 'Não foi possível apagar.' };
  return done(`Cupom ${c} apagado.`);
}
