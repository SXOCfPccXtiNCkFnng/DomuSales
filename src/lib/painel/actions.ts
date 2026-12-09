'use server';

import { revalidatePath } from 'next/cache';
import { supabaseAdmin } from '@/lib/supabase';
import { currentAccount } from '@/lib/auth/session';
import { CHANNEL_IDS, type Channel } from '@/lib/channels';
import { parsePrice } from '@/lib/store/rules';
import { isAmazonTag } from '@/lib/links/amazon-tag';

/**
 * Ações do painel que gravam no banco. Sem banco (demonstração), conferem os dados e
 * respondem `demo: true`, e a tela mostra o resultado só no navegador.
 */

export type ActionResult = { ok: true; demo?: boolean; id?: string } | { ok: false; error: string };

async function ctx() {
  const db = supabaseAdmin();
  if (!db) return { demo: true as const };
  const account = await currentAccount();
  if (!account) return { demo: false as const, error: 'Sua sessão terminou. Entre de novo.' };
  return { demo: false as const, db, account };
}

const SALE_TITLE_MAX = 120;
const SALE_MAX = 1_000_000;

/** Venda lançada à mão: presencial ou pedido de um produto próprio que chegou pelo WhatsApp. */
export async function addSaleAction(input: { title: string; value: string; kind: 'PRESENCIAL' | 'ESTOQUE_PROPRIO'; productId?: string }): Promise<ActionResult> {
  const title = String(input?.title ?? '').trim();
  const value = parsePrice(String(input?.value ?? ''));
  const kind = input?.kind === 'ESTOQUE_PROPRIO' ? 'ESTOQUE_PROPRIO' : 'PRESENCIAL';
  if (title.length < 2) return { ok: false, error: 'Diga o que foi vendido.' };
  if (title.length > SALE_TITLE_MAX) return { ok: false, error: `Use no máximo ${SALE_TITLE_MAX} caracteres.` };
  if (value === null || value <= 0) return { ok: false, error: 'Informe o valor da venda.' };
  if (value > SALE_MAX) return { ok: false, error: 'Valor alto demais. Confira o número.' };
  const c = await ctx();
  if (c.demo) return { ok: true, demo: true };
  if ('error' in c) return { ok: false, error: c.error! };
  // O produto (opcional) precisa ser da conta.
  let productId: string | null = null;
  if (input?.productId && /^[0-9a-f-]{36}$/i.test(input.productId)) {
    const { data } = await c.db.from('products').select('id').eq('id', input.productId).eq('account_id', c.account.id).maybeSingle<{ id: string }>();
    productId = data?.id ?? null;
  }
  const { data, error } = await c.db
    .from('sales')
    .insert({ account_id: c.account.id, channel: kind, product_id: productId, description: title, amount: value, commission: null })
    .select('id')
    .single<{ id: string }>();
  if (error || !data) return { ok: false, error: 'Não deu para lançar. Tente de novo.' };
  revalidatePath('/painel', 'layout');
  return { ok: true, id: data.id };
}

/** Apaga uma venda lançada à mão (as que vieram das integrações não se apagam). */
export async function deleteSaleAction(id: string): Promise<ActionResult> {
  const c = await ctx();
  if (c.demo) return { ok: true, demo: true };
  if ('error' in c) return { ok: false, error: c.error! };
  if (!/^[0-9a-f-]{36}$/i.test(String(id))) return { ok: false, error: 'Venda não encontrada.' };
  const { error } = await c.db.from('sales').delete().eq('id', id).eq('account_id', c.account.id).is('external_id', null);
  if (error) return { ok: false, error: 'Não deu para apagar. Tente de novo.' };
  revalidatePath('/painel', 'layout');
  return { ok: true };
}

const TAG_MAX = 120;

/** Liga ou desliga um programa de afiliados e guarda o ID de afiliado. */
export async function saveProgramAction(input: { channel: string; on: boolean; tag?: string }): Promise<ActionResult> {
  const channel = String(input?.channel ?? '') as Channel;
  if (!CHANNEL_IDS.includes(channel) || channel === 'ESTOQUE_PROPRIO' || channel === 'PRESENCIAL') return { ok: false, error: 'Programa inválido.' };
  const tag = String(input?.tag ?? '').trim();
  if (tag.length > TAG_MAX) return { ok: false, error: `Use no máximo ${TAG_MAX} caracteres.` };
  const c = await ctx();
  if (c.demo) return { ok: true, demo: true };
  if ('error' in c) return { ok: false, error: c.error! };
  if (!input?.on) {
    await c.db.from('affiliate_accounts').delete().eq('account_id', c.account.id).eq('channel', channel);
    revalidatePath('/painel/programas');
    revalidatePath('/painel/produtos');
    return { ok: true };
  }
  if (channel === 'AMAZON' && tag && !isAmazonTag(tag)) return { ok: false, error: 'A tag da Amazon termina com um número, por exemplo: sualoja-20.' };
  // Mantém credentials/sync_status se a pessoa só mudar a tag (não apaga a conexão da API).
  const { data: existing } = await c.db
    .from('affiliate_accounts')
    .select('credentials, sync_status, last_sync_at')
    .eq('account_id', c.account.id)
    .eq('channel', channel)
    .maybeSingle<{ credentials: string | null; sync_status: string; last_sync_at: string | null }>();
  const { error } = await c.db.from('affiliate_accounts').upsert(
    {
      account_id: c.account.id,
      channel,
      affiliate_tag: tag || null,
      credentials: existing?.credentials ?? null,
      sync_status: existing?.sync_status ?? 'LINK',
      last_sync_at: existing?.last_sync_at ?? null,
    },
    { onConflict: 'account_id,channel' },
  );
  if (error) return { ok: false, error: 'Não deu para salvar. Tente de novo.' };
  revalidatePath('/painel/programas');
  return { ok: true };
}

/** Coloca a loja no ar ou tira do ar (a página pública passa a mostrar "loja fora do ar"). */
export async function setStorePublishedAction(slug: string, published: boolean): Promise<ActionResult> {
  const c = await ctx();
  if (c.demo) return { ok: true, demo: true };
  if ('error' in c) return { ok: false, error: c.error! };
  const { data, error } = await c.db
    .from('stores')
    .update({ published: Boolean(published), updated_at: new Date().toISOString() })
    .eq('slug', String(slug))
    .eq('account_id', c.account.id)
    .select('id');
  if (error || !data?.length) return { ok: false, error: 'Não deu para mudar agora. Tente de novo.' };
  revalidatePath('/painel/lojas');
  revalidatePath(`/${slug}`);
  return { ok: true };
}

/** Exclui a loja e os produtos dela (pede o endereço da loja digitado, para confirmar). */
export async function deleteStoreAction(slug: string, confirm: string): Promise<ActionResult> {
  if (
    String(confirm ?? '')
      .trim()
      .toLowerCase() !== String(slug)
  )
    return { ok: false, error: 'Digite o endereço da loja para confirmar.' };
  const c = await ctx();
  if (c.demo) return { ok: true, demo: true };
  if ('error' in c) return { ok: false, error: c.error! };
  const { data: store } = await c.db.from('stores').select('id').eq('slug', slug).eq('account_id', c.account.id).maybeSingle<{ id: string }>();
  if (!store) return { ok: false, error: 'Loja não encontrada.' };
  const { data: links } = await c.db.from('store_products').select('product_id').eq('store_id', store.id).returns<{ product_id: string }[]>();
  const { error } = await c.db.from('stores').delete().eq('id', store.id);
  if (error) return { ok: false, error: 'Não deu para excluir agora. Tente de novo.' };
  // Os produtos são da loja (cada loja tem os seus): saem junto. As vendas ficam, sem o produto.
  const ids = (links ?? []).map((l) => l.product_id);
  if (ids.length) await c.db.from('products').delete().in('id', ids).eq('account_id', c.account.id);
  revalidatePath('/painel', 'layout');
  return { ok: true };
}
