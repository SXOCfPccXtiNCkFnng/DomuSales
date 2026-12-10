'use server';

import { revalidatePath } from 'next/cache';
import { supabaseAdmin } from '@/lib/supabase';
import { currentAccount } from '@/lib/auth/session';
import { planById } from '@/lib/plans';
import { MAX_PRODUCTS } from '@/lib/store/rules';
import { syncMlSeller } from '@/lib/mercadolivre/sync';
import { syncShopeeSeller } from '@/lib/shopee/seller-sync';
import { isSellerProvider, SELLER_PROVIDERS, type SellerProvider } from './providers';

export type SellerActionResult = { ok: true; message: string } | { ok: false; error: string };

type Ctx = { ok: true; db: NonNullable<ReturnType<typeof supabaseAdmin>>; account: NonNullable<Awaited<ReturnType<typeof currentAccount>>> } | { ok: false; error: string };

async function ctx(provider: unknown): Promise<Ctx> {
  if (!isSellerProvider(provider)) return { ok: false, error: 'Plataforma inválida.' };
  const db = supabaseAdmin();
  if (!db) return { ok: false, error: `Na demonstração a conexão ${SELLER_PROVIDERS[provider].com} não fica salva.` };
  const account = await currentAccount();
  if (!account) return { ok: false, error: 'Sua sessão terminou. Entre de novo.' };
  return { ok: true, db, account };
}

const plural = (n: number, one: string, many: string) => `${n.toLocaleString('pt-BR')} ${n === 1 ? one : many}`;

/** Botão "Atualizar agora": anúncios, preços e vendas dos últimos 30 dias. */
export async function syncSellerAction(provider: SellerProvider): Promise<SellerActionResult> {
  const c = await ctx(provider);
  if (!c.ok) return { ok: false, error: c.error };
  const r = provider === 'SHOPEE' ? await syncShopeeSeller(c.db, c.account.id, { days: 30 }) : await syncMlSeller(c.db, c.account.id, { days: 30 });
  revalidatePath('/painel', 'layout');
  if (r.error) return { ok: false, error: r.error };
  return { ok: true, message: `Pronto: ${plural(r.listings, 'anúncio', 'anúncios')} e ${plural(r.sales, 'venda', 'vendas')} nos últimos 30 dias.` };
}

/** Desliga a loja: some a lista de anúncios; os produtos que já estão nas lojas e as vendas ficam. */
export async function disconnectSellerAction(provider: SellerProvider): Promise<SellerActionResult> {
  const c = await ctx(provider);
  if (!c.ok) return { ok: false, error: c.error };
  await c.db.from('seller_listings').delete().eq('account_id', c.account.id).eq('provider', provider);
  await c.db.from('seller_connections').delete().eq('account_id', c.account.id).eq('provider', provider);
  revalidatePath('/painel', 'layout');
  return { ok: true, message: `Loja ${SELLER_PROVIDERS[provider].de} desconectada.` };
}

const LISTING_ID: Record<SellerProvider, RegExp> = { MERCADO_LIVRE: /^[A-Z]{3}\d{4,20}$/, SHOPEE: /^\d{3,20}$/ };

/** Coloca um anúncio da loja do vendedor numa loja da pessoa (vira produto, no fim da vitrine). */
export async function addListingToStoreAction(provider: SellerProvider, listingId: string, storeSlug: string): Promise<SellerActionResult> {
  const c = await ctx(provider);
  if (!c.ok) return { ok: false, error: c.error };
  const { db, account } = c;
  const def = SELLER_PROVIDERS[provider];
  if (!LISTING_ID[provider].test(String(listingId))) return { ok: false, error: 'Anúncio inválido.' };
  const [{ data: listing }, { data: store }] = await Promise.all([
    db
      .from('seller_listings')
      .select('external_id, title, price, old_price, image_url, permalink')
      .eq('account_id', account.id)
      .eq('provider', provider)
      .eq('external_id', listingId)
      .maybeSingle<{ external_id: string; title: string; price: number | null; old_price: number | null; image_url: string | null; permalink: string }>(),
    db.from('stores').select('id, slug, name').eq('account_id', account.id).eq('slug', storeSlug).maybeSingle<{ id: string; slug: string; name: string }>(),
  ]);
  if (!listing) return { ok: false, error: `Esse anúncio não está mais na sua loja ${def.de}. Atualize a lista.` };
  if (!store) return { ok: false, error: 'Loja não encontrada.' };

  const { data: links } = await db
    .from('store_products')
    .select('position, products(channel, external_id)')
    .eq('store_id', store.id)
    .returns<{ position: number; products: { channel: string; external_id: string | null } | null }[]>();
  if ((links ?? []).some((l) => l.products?.channel === def.channel && l.products.external_id === listing.external_id)) {
    return { ok: false, error: `Esse anúncio já está em ${store.name}.` };
  }
  if ((links?.length ?? 0) >= MAX_PRODUCTS) return { ok: false, error: `${store.name} já tem ${MAX_PRODUCTS} produtos, o máximo por loja.` };
  const plan = planById(account.plan);
  if (plan.products !== null) {
    const { count } = await db.from('products').select('id', { count: 'exact', head: true }).eq('account_id', account.id);
    if ((count ?? 0) >= plan.products) return { ok: false, error: `O plano ${plan.name} vai até ${plan.products} produtos somando todas as lojas.` };
  }

  const { data: product, error } = await db
    .from('products')
    .insert({
      account_id: account.id,
      channel: def.channel,
      external_id: listing.external_id,
      title: listing.title,
      price: listing.price,
      old_price: listing.old_price,
      image_url: listing.image_url,
      affiliate_url: listing.permalink,
    })
    .select('id')
    .single<{ id: string }>();
  if (error || !product) return { ok: false, error: 'Não deu para colocar na loja. Tente de novo.' };
  const position = Math.max(-1, ...(links ?? []).map((l) => l.position)) + 1;
  const { error: lErr } = await db.from('store_products').insert({ store_id: store.id, product_id: product.id, position });
  if (lErr) {
    await db.from('products').delete().eq('id', product.id).eq('account_id', account.id);
    return { ok: false, error: 'Não deu para colocar na loja. Tente de novo.' };
  }
  revalidatePath('/painel', 'layout');
  revalidatePath(`/${store.slug}`);
  return { ok: true, message: `Colocado em ${store.name}.` };
}
