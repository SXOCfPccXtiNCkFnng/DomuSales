'use server';

import { revalidatePath } from 'next/cache';
import { supabaseAdmin } from '@/lib/supabase';
import { currentAccount } from '@/lib/auth/session';
import { CHANNEL_IDS, type Channel } from '@/lib/channels';
import { parsePrice } from '@/lib/store/rules';
import { isAmazonTag } from '@/lib/links/amazon-tag';
import { isMlHost, isMlShortHost, mlTagFromUrl, retagMl } from '@/lib/links/ml-tag';
import { isShopeeHost, isShopeeShortHost, parseShopeeId, retagShopee, shopeeIdFromUrl } from '@/lib/links/shopee-tag';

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
  if (!CHANNEL_IDS.includes(channel) || channel === 'ESTOQUE_PROPRIO' || channel === 'PRESENCIAL' || channel === 'ML_LOJA' || channel === 'SHOPEE_LOJA') return { ok: false, error: 'Programa inválido.' };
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

/** Segue o link curto do ML (meli.la) até o endereço com a etiqueta, sem sair dos domínios do ML. */
async function expandMlLink(link: string): Promise<string> {
  let url = link;
  for (let i = 0; i < 4; i++) {
    const host = new URL(url).hostname;
    if (!isMlShortHost(host) && !(isMlHost(host) && !mlTagFromUrl(url))) return url;
    const res = await fetch(url, { redirect: 'manual', signal: AbortSignal.timeout(6000), headers: { 'user-agent': 'Mozilla/5.0 (compatible; DomuSales/1.0)' } });
    const next = res.headers.get('location');
    if (!next) return url;
    const resolved = new URL(next, url);
    if (resolved.protocol !== 'https:' || !(isMlHost(resolved.hostname) || isMlShortHost(resolved.hostname))) return url;
    url = resolved.toString();
  }
  return url;
}

/**
 * Mercado Livre: a pessoa cola UM link gerado no ML (meli.la ou o endereço com matt_word).
 * Tiramos a etiqueta e o número da conta e colocamos em todos os links de produto do ML.
 */
export async function saveMlLinkAction(input: { link: string }): Promise<{ ok: true; tag: string; demo?: boolean; updated?: number } | { ok: false; error: string }> {
  const link = String(input?.link ?? '').trim();
  let parsed: URL;
  try {
    parsed = new URL(link);
  } catch {
    return { ok: false, error: 'Cole o link inteiro, começando com https://.' };
  }
  if (parsed.protocol !== 'https:' || !(isMlHost(parsed.hostname) || isMlShortHost(parsed.hostname))) {
    return { ok: false, error: 'Esse não é um link do Mercado Livre. Gere o link no botão Compartilhar do produto, no app ou site do ML.' };
  }
  let tag: string | null = null;
  try {
    tag = mlTagFromUrl(await expandMlLink(link));
  } catch {
    return { ok: false, error: 'Não conseguimos abrir esse link agora. Tente de novo.' };
  }
  if (!tag) return { ok: false, error: 'Esse link não tem a sua etiqueta de afiliado. Use um link gerado pelo Mercado Livre logado na sua conta de afiliado.' };

  const c = await ctx();
  if (c.demo) return { ok: true, tag, demo: true };
  if ('error' in c) return { ok: false, error: c.error! };
  const { data: existing } = await c.db
    .from('affiliate_accounts')
    .select('affiliate_tag, credentials, sync_status, last_sync_at')
    .eq('account_id', c.account.id)
    .eq('channel', 'MERCADO_LIVRE')
    .maybeSingle<{ affiliate_tag: string | null; credentials: string | null; sync_status: string; last_sync_at: string | null }>();
  const { error } = await c.db.from('affiliate_accounts').upsert(
    {
      account_id: c.account.id,
      channel: 'MERCADO_LIVRE',
      affiliate_tag: tag,
      credentials: existing?.credentials ?? null,
      sync_status: existing?.sync_status ?? 'LINK',
      last_sync_at: existing?.last_sync_at ?? null,
    },
    { onConflict: 'account_id,channel' },
  );
  if (error) return { ok: false, error: 'Não deu para salvar. Tente de novo.' };

  // Produtos do ML que já estão nas lojas passam a levar a etiqueta (os gerados pelo ML ficam como estão).
  const { data: products } = await c.db
    .from('products')
    .select('id, affiliate_url')
    .eq('account_id', c.account.id)
    .eq('channel', 'MERCADO_LIVRE')
    .returns<{ id: string; affiliate_url: string | null }[]>();
  let updated = 0;
  for (const p of products ?? []) {
    const next = retagMl(p.affiliate_url, existing?.affiliate_tag, tag);
    if (next && next !== p.affiliate_url) {
      const { error: uErr } = await c.db.from('products').update({ affiliate_url: next }).eq('id', p.id).eq('account_id', c.account.id);
      if (!uErr) updated++;
    }
  }
  revalidatePath('/painel/programas');
  revalidatePath('/painel/produtos');
  return { ok: true, tag, updated };
}

/** Segue o link curto da Shopee (s.shopee.com.br) até o produto com utm_source=an_<ID>, sem sair dos domínios da Shopee. */
async function expandShopeeLink(link: string): Promise<string> {
  let url = link;
  for (let i = 0; i < 4; i++) {
    const host = new URL(url).hostname;
    if (shopeeIdFromUrl(url) || !(isShopeeShortHost(host) || isShopeeHost(host))) return url;
    const res = await fetch(url, { redirect: 'manual', signal: AbortSignal.timeout(6000), headers: { 'user-agent': 'Mozilla/5.0 (compatible; DomuSales/1.0)' } });
    const next = res.headers.get('location');
    if (!next) return url;
    const resolved = new URL(next, url);
    if (resolved.protocol !== 'https:' || !(isShopeeHost(resolved.hostname) || isShopeeShortHost(resolved.hostname))) return url;
    url = resolved.toString();
  }
  return url;
}

/**
 * Shopee sem a API: a pessoa cola UM link gerado no portal de afiliados (ou o ID, an_123...).
 * Tiramos o ID de afiliado e colocamos nos links comuns da Shopee da loja (lib/links/shopee-tag.ts).
 */
export async function saveShopeeLinkAction(input: { link: string }): Promise<{ ok: true; tag: string; demo?: boolean; updated?: number } | { ok: false; error: string }> {
  const text = String(input?.link ?? '').trim();
  let id = parseShopeeId(text);
  if (!id) {
    let parsed: URL;
    try {
      parsed = new URL(text);
    } catch {
      return { ok: false, error: 'Cole o link inteiro, começando com https://.' };
    }
    if (parsed.protocol !== 'https:' || !(isShopeeHost(parsed.hostname) || isShopeeShortHost(parsed.hostname))) {
      return { ok: false, error: 'Esse não é um link da Shopee. Gere o link no portal de afiliados da Shopee (Oferta de produto → Obter link).' };
    }
    try {
      id = shopeeIdFromUrl(await expandShopeeLink(text));
    } catch {
      return { ok: false, error: 'Não conseguimos abrir esse link agora. Tente de novo.' };
    }
  }
  if (!id) return { ok: false, error: 'Esse link não tem o seu ID de afiliado. Use um link gerado no portal de afiliados da Shopee, logado na sua conta.' };

  const c = await ctx();
  if (c.demo) return { ok: true, tag: id, demo: true };
  if ('error' in c) return { ok: false, error: c.error! };
  const { data: existing } = await c.db
    .from('affiliate_accounts')
    .select('affiliate_tag, credentials, sync_status, last_sync_at')
    .eq('account_id', c.account.id)
    .eq('channel', 'SHOPEE')
    .maybeSingle<{ affiliate_tag: string | null; credentials: string | null; sync_status: string; last_sync_at: string | null }>();
  const { error } = await c.db.from('affiliate_accounts').upsert(
    {
      account_id: c.account.id,
      channel: 'SHOPEE',
      affiliate_tag: id,
      credentials: existing?.credentials ?? null,
      sync_status: existing?.sync_status ?? 'LINK',
      last_sync_at: existing?.last_sync_at ?? null,
    },
    { onConflict: 'account_id,channel' },
  );
  if (error) return { ok: false, error: 'Não deu para salvar. Tente de novo.' };

  // Produtos da Shopee que já estão nas lojas com link comum passam a levar o ID.
  const { data: products } = await c.db
    .from('products')
    .select('id, affiliate_url')
    .eq('account_id', c.account.id)
    .eq('channel', 'SHOPEE')
    .returns<{ id: string; affiliate_url: string | null }[]>();
  let updated = 0;
  for (const p of products ?? []) {
    const next = retagShopee(p.affiliate_url, existing?.affiliate_tag, id);
    if (next && next !== p.affiliate_url) {
      const { error: uErr } = await c.db.from('products').update({ affiliate_url: next }).eq('id', p.id).eq('account_id', c.account.id);
      if (!uErr) updated++;
    }
  }
  revalidatePath('/painel/programas');
  revalidatePath('/painel/produtos');
  return { ok: true, tag: id, updated };
}
