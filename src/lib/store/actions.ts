'use server';

import { revalidatePath } from 'next/cache';
import { after } from 'next/server';
import { describeMissing } from '@/lib/ai/describe';
import { supabaseAdmin } from '@/lib/supabase';
import { currentAccount, type Account } from '@/lib/auth/session';
import { planById, storesLabel } from '@/lib/plans';
import { DEMO_PRODUCTS, DEMO_STORES } from '@/lib/demo';
import { checkSlug, checkStoreDraft, cleanHighlights, normalizeWhatsapp, parsePrice, type StoreDraft, type StoreErrors } from './rules';
import { DEFAULT_FONT, DEFAULT_HERO } from './look';
import { LIBRARY_BACKGROUNDS } from './themes';
import { withAmazonTag } from '@/lib/links/amazon-tag';
import { withMlTag } from '@/lib/links/ml-tag';
import { withShopeeId } from '@/lib/links/shopee-tag';

/** Depois de criar ou editar: a lista de lojas e o painel atualizam sem precisar dar F5. */
function refreshStorePaths(slug: string, previousSlug?: string, accountId?: string) {
  // Descrições dos produtos pela IA, depois da resposta (não atrasa o salvar).
  if (accountId) after(() => describeMissing(accountId).catch(() => 0));
  revalidatePath('/painel', 'layout');
  revalidatePath('/painel/lojas');
  revalidatePath('/painel/produtos');
  revalidatePath(`/${slug}`);
  if (previousSlug && previousSlug !== slug) revalidatePath(`/${previousSlug}`);
}

/** A imagem de fundo só pode ser uma foto pronta ou um arquivo desta conta no Storage. */
/** Foto enviada pela própria conta (Storage) ou, na demonstração, data URL. */
function uploadAllowed(url: string, accountId: string | null): boolean {
  if (!url) return true;
  if (!accountId) return /^data:image\/(png|jpeg|webp);base64,/.test(url); // demonstração: fica só no navegador
  const base = (process.env.NEXT_PUBLIC_SUPABASE_URL || '').replace(/\/$/, '');
  return Boolean(base) && url.startsWith(`${base}/storage/v1/object/public/lojas/${accountId}/`);
}

function heroAllowed(url: string, accountId: string | null): boolean {
  return LIBRARY_BACKGROUNDS.has(url) || uploadAllowed(url, accountId);
}

/** Produtos do catálogo usam a foto do catálogo; os colados e os próprios, só foto enviada. */
function productImagesAllowed(d: StoreDraft, accountId: string | null): boolean {
  return d.products.every((p) => p.source === 'catalog' || uploadAllowed(String(p.image ?? ''), accountId));
}

/**
 * Limites do plano (plans.ts): quantas lojas e quantos produtos a conta pode ter.
 * storeId: loja sendo editada (os produtos dela saem da conta antes de somar os novos).
 */
async function planLimitError(db: NonNullable<ReturnType<typeof supabaseAdmin>>, account: Account, productCount: number, storeId?: string): Promise<StoreErrors | null> {
  const plan = planById(account.plan);
  if (!storeId) {
    const { count } = await db.from('stores').select('id', { count: 'exact', head: true }).eq('account_id', account.id);
    if ((count ?? 0) >= plan.stores) {
      return { form: `O plano ${plan.name} libera ${storesLabel(plan.stores)}.${plan.id === 'ESSENCIAL' ? ' Para ter mais lojas, passe para o Pro.' : ''}` };
    }
  }
  if (plan.products === null) return null;
  const { count: total } = await db.from('products').select('id', { count: 'exact', head: true }).eq('account_id', account.id);
  let mine = 0;
  if (storeId) {
    const { count } = await db.from('store_products').select('product_id', { count: 'exact', head: true }).eq('store_id', storeId);
    mine = count ?? 0;
  }
  const after = (total ?? 0) - mine + productCount;
  if (after > plan.products) {
    const left = Math.max(0, plan.products - ((total ?? 0) - mine));
    return { products: `O plano ${plan.name} vai até ${plan.products} produtos somando todas as lojas. Nesta loja cabem mais ${left}.` };
  }
  return null;
}

export type SlugCheck = { ok: boolean; message: string };

/** O endereço está livre? (formato, reservados e lojas que já existem) */
export async function checkSlugAction(slug: string, ownSlug?: string): Promise<SlugCheck> {
  const bad = checkSlug(slug);
  if (bad) return { ok: false, message: bad };
  if (ownSlug && slug === ownSlug) return { ok: true, message: 'É o endereço atual da loja.' };
  const db = supabaseAdmin();
  if (!db) {
    const taken = DEMO_STORES.some((s) => s.slug === slug);
    return taken ? { ok: false, message: 'Esse endereço já é de outra loja.' } : { ok: true, message: 'Endereço livre.' };
  }
  const { data, error } = await db.from('stores').select('id').eq('slug', slug).maybeSingle();
  if (error) return { ok: false, message: 'Não deu para conferir agora. Tente de novo.' };
  return data ? { ok: false, message: 'Esse endereço já é de outra loja.' } : { ok: true, message: 'Endereço livre.' };
}

function sanitize(input: StoreDraft): StoreDraft {
  return {
    name: String(input?.name ?? '').trim(),
    slug: String(input?.slug ?? '').trim(),
    tagline: String(input?.tagline ?? '').trim(),
    color: String(input?.color ?? ''),
    headline: String(input?.headline ?? '').trim(),
    about: String(input?.about ?? '').trim(),
    highlights: cleanHighlights(input?.highlights ?? []),
    heroImage: String(input?.heroImage ?? ''),
    heroStyle: input?.heroStyle ?? DEFAULT_HERO,
    font: input?.font ?? DEFAULT_FONT,
    whatsapp: String(input?.whatsapp ?? ''),
    products: Array.isArray(input?.products) ? input.products : [],
    publish: Boolean(input?.publish),
  };
}

type AffiliateTags = { amazon: string | null; ml: string | null; shopee: string | null };

/** IDs de afiliado salvos em Programas: tag da Amazon, etiqueta do Mercado Livre e ID de afiliado da Shopee. */
async function affiliateTagsOf(db: NonNullable<ReturnType<typeof supabaseAdmin>>, accountId: string): Promise<AffiliateTags> {
  const { data } = await db
    .from('affiliate_accounts')
    .select('channel, affiliate_tag')
    .eq('account_id', accountId)
    .in('channel', ['AMAZON', 'MERCADO_LIVRE', 'SHOPEE'])
    .returns<{ channel: string; affiliate_tag: string | null }[]>();
  const of = (c: string) => data?.find((r) => r.channel === c)?.affiliate_tag ?? null;
  return { amazon: of('AMAZON'), ml: of('MERCADO_LIVRE'), shopee: of('SHOPEE') };
}

/** Link do produto com o ID de afiliado da pessoa (Amazon: tag; Mercado Livre: etiqueta; Shopee: an_<ID>). */
function affiliateUrl(url: string | null, channel: string, tags: AffiliateTags): string | null {
  if (channel === 'AMAZON') return withAmazonTag(url, tags.amazon);
  if (channel === 'MERCADO_LIVRE') return withMlTag(url, tags.ml);
  if (channel === 'SHOPEE') return withShopeeId(url, tags.shopee);
  return url;
}

function productRow(p: StoreDraft['products'][number], tags: AffiliateTags = { amazon: null, ml: null, shopee: null }) {
  const catalog = p.catalogId ? DEMO_PRODUCTS.find((x) => x.id === p.catalogId) : undefined;
  const price = parsePrice(p.price);
  const old = typeof p.oldPrice === 'number' && Number.isFinite(p.oldPrice) && price !== null && p.oldPrice > price ? Math.round(p.oldPrice * 100) / 100 : null;
  const commission = typeof p.commissionPct === 'number' && p.commissionPct > 0 && p.commissionPct <= 100 ? Math.round(p.commissionPct * 100) / 100 : null;
  const externalId = p.source !== 'own' && typeof p.externalId === 'string' && /^[\w:.-]{1,120}$/.test(p.externalId) ? p.externalId : null;
  return {
    channel: p.channel,
    title: p.title.trim(),
    price,
    old_price: catalog?.oldPrice ?? old,
    image_url: catalog?.image ?? (p.image || null),
    affiliate_url: p.source === 'own' ? null : affiliateUrl(p.url ?? catalog?.url ?? null, p.channel, tags),
    category: p.category?.trim() || catalog?.category || null,
    commission_pct: catalog?.commissionPct ?? commission,
    external_id: externalId,
  };
}

export type CreateResult = { ok: true; slug: string; demo: boolean; published: boolean } | { ok: false; errors: StoreErrors };

/**
 * Cria a loja com os produtos escolhidos. Valida tudo de novo aqui (o formulário
 * pode ser burlado). Sem Supabase, só confere e responde (modo demonstração).
 */
export async function createStoreAction(input: StoreDraft): Promise<CreateResult> {
  const draft = sanitize(input);
  const errors = checkStoreDraft(draft);
  if (Object.keys(errors).length) return { ok: false, errors };

  const free = await checkSlugAction(draft.slug);
  if (!free.ok) return { ok: false, errors: { slug: free.message } };

  const db = supabaseAdmin();
  if (!db) {
    if (!heroAllowed(draft.heroImage, null)) return { ok: false, errors: { heroImage: 'Imagem de fundo inválida. Escolha outra.' } };
    if (!productImagesAllowed(draft, null)) return { ok: false, errors: { products: 'Foto de produto inválida. Envie de novo.' } };
    return { ok: true, slug: draft.slug, demo: true, published: draft.publish };
  }

  // O catálogo "em alta" ainda é de exemplo: só vale na demonstração (chega com as APIs dos programas).
  if (draft.products.some((p) => p.source === 'catalog')) return { ok: false, errors: { products: 'Cole o link do produto ou cadastre um produto seu.' } };

  const account = await currentAccount();
  if (!account) return { ok: false, errors: { form: 'Sua sessão terminou. Entre de novo para criar a loja.' } };
  if (!heroAllowed(draft.heroImage, account.id)) return { ok: false, errors: { heroImage: 'Imagem de fundo inválida. Envie a foto de novo.' } };
  if (!productImagesAllowed(draft, account.id)) return { ok: false, errors: { products: 'Foto de produto inválida. Envie de novo.' } };
  const limit = await planLimitError(db, account, draft.products.length);
  if (limit) return { ok: false, errors: limit };

  const { data: store, error } = await db
    .from('stores')
    .insert({
      account_id: account.id,
      slug: draft.slug,
      name: draft.name,
      tagline: draft.tagline || null,
      color: draft.color,
      headline: draft.headline || null,
      about: draft.about || null,
      highlights: draft.highlights,
      hero_image_url: draft.heroImage || null,
      hero_style: draft.heroStyle,
      font: draft.font,
      whatsapp: draft.whatsapp ? normalizeWhatsapp(draft.whatsapp) : null,
      published: draft.publish,
    })
    .select('id')
    .single();
  if (error || !store) {
    // 23505: alguém pegou o mesmo endereço entre a conferência e o salvamento.
    if (error?.code === '23505') return { ok: false, errors: { slug: 'Esse endereço acabou de ser usado. Escolha outro.' } };
    return { ok: false, errors: { form: 'Não foi possível criar a loja. Tente de novo.' } };
  }

  if (draft.products.length) {
    const tags = await affiliateTagsOf(db, account.id);
    const rows = draft.products.map((p) => ({ account_id: account.id, ...productRow(p, tags) }));
    const { data: products, error: pErr } = await db.from('products').insert(rows).select('id');
    if (pErr || !products) {
      await db.from('stores').delete().eq('id', store.id);
      return { ok: false, errors: { form: 'Não foi possível salvar os produtos. Tente de novo.' } };
    }
    const { error: lErr } = await db.from('store_products').insert(products.map((p, i) => ({ store_id: store.id, product_id: p.id, position: i })));
    if (lErr) {
      await db
        .from('products')
        .delete()
        .in(
          'id',
          products.map((p) => p.id),
        );
      await db.from('stores').delete().eq('id', store.id);
      return { ok: false, errors: { form: 'Não foi possível montar a vitrine. Tente de novo.' } };
    }
  }

  refreshStorePaths(draft.slug, undefined, account.id);
  return { ok: true, slug: draft.slug, demo: false, published: draft.publish };
}

/**
 * Salva a edição de uma loja que já existe. Produtos que continuam na loja mantêm o mesmo id
 * (e o histórico de cliques e vendas); os novos são criados e os retirados, apagados.
 */
export async function updateStoreAction(originalSlug: string, input: StoreDraft): Promise<CreateResult> {
  const draft = sanitize(input);
  const errors = checkStoreDraft(draft);
  if (Object.keys(errors).length) return { ok: false, errors };

  const free = await checkSlugAction(draft.slug, String(originalSlug ?? ''));
  if (!free.ok) return { ok: false, errors: { slug: free.message } };

  const db = supabaseAdmin();
  if (!db) {
    if (!heroAllowed(draft.heroImage, null)) return { ok: false, errors: { heroImage: 'Imagem de fundo inválida. Escolha outra.' } };
    if (!productImagesAllowed(draft, null)) return { ok: false, errors: { products: 'Foto de produto inválida. Envie de novo.' } };
    return { ok: true, slug: draft.slug, demo: true, published: draft.publish };
  }

  if (draft.products.some((p) => p.source === 'catalog')) return { ok: false, errors: { products: 'Cole o link do produto ou cadastre um produto seu.' } };
  const account = await currentAccount();
  if (!account) return { ok: false, errors: { form: 'Sua sessão terminou. Entre de novo para salvar.' } };
  if (!heroAllowed(draft.heroImage, account.id)) return { ok: false, errors: { heroImage: 'Imagem de fundo inválida. Envie a foto de novo.' } };
  if (!productImagesAllowed(draft, account.id)) return { ok: false, errors: { products: 'Foto de produto inválida. Envie de novo.' } };

  // Só a dona da loja edita.
  const { data: store } = await db.from('stores').select('id').eq('slug', originalSlug).eq('account_id', account.id).maybeSingle<{ id: string }>();
  if (!store) return { ok: false, errors: { form: 'Loja não encontrada.' } };
  const limit = await planLimitError(db, account, draft.products.length, store.id);
  if (limit) return { ok: false, errors: limit };
  const { data: links } = await db.from('store_products').select('product_id').eq('store_id', store.id).returns<{ product_id: string }[]>();
  const current = new Set((links ?? []).map((l) => l.product_id));

  const { error } = await db
    .from('stores')
    .update({
      slug: draft.slug,
      name: draft.name,
      tagline: draft.tagline || null,
      color: draft.color,
      headline: draft.headline || null,
      about: draft.about || null,
      highlights: draft.highlights,
      hero_image_url: draft.heroImage || null,
      hero_style: draft.heroStyle,
      font: draft.font,
      whatsapp: draft.whatsapp ? normalizeWhatsapp(draft.whatsapp) : null,
      published: draft.publish,
      updated_at: new Date().toISOString(),
    })
    .eq('id', store.id);
  if (error) {
    if (error.code === '23505') return { ok: false, errors: { slug: 'Esse endereço acabou de ser usado. Escolha outro.' } };
    return { ok: false, errors: { form: 'Não foi possível salvar. Tente de novo.' } };
  }

  // Produtos: atualiza os que ficaram, cria os novos, na ordem da lista.
  const ids: string[] = [];
  const tags = await affiliateTagsOf(db, account.id);
  for (const p of draft.products) {
    if (p.dbId && current.has(p.dbId)) {
      const { error: uErr } = await db.from('products').update(productRow(p, tags)).eq('id', p.dbId).eq('account_id', account.id);
      if (uErr) return { ok: false, errors: { form: 'Não foi possível salvar os produtos. Tente de novo.' } };
      ids.push(p.dbId);
    } else {
      const { data: created, error: iErr } = await db
        .from('products')
        .insert({ account_id: account.id, ...productRow(p, tags) })
        .select('id')
        .single<{ id: string }>();
      if (iErr || !created) return { ok: false, errors: { form: 'Não foi possível salvar os produtos. Tente de novo.' } };
      ids.push(created.id);
    }
  }
  await db.from('store_products').delete().eq('store_id', store.id);
  if (ids.length) {
    const { error: lErr } = await db.from('store_products').insert(ids.map((id, i) => ({ store_id: store.id, product_id: id, position: i })));
    if (lErr) return { ok: false, errors: { form: 'Não foi possível montar a vitrine. Tente de novo.' } };
  }
  const removed = [...current].filter((id) => !ids.includes(id));
  if (removed.length) await db.from('products').delete().in('id', removed).eq('account_id', account.id);

  refreshStorePaths(draft.slug, originalSlug, account.id);
  return { ok: true, slug: draft.slug, demo: false, published: draft.publish };
}
