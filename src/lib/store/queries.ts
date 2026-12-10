import { cache } from 'react';
import { supabaseAdmin } from '@/lib/supabase';
import { CHANNEL_IDS, type Channel } from '@/lib/channels';
import { productsOf, storeBySlug, type Product, type Store } from '@/lib/demo';
import { isHeroStyle, isStoreFont } from './look';

/** Foto usada quando o produto ainda não tem imagem (link colado sem API, produto próprio sem foto). */
export const NO_IMAGE = '/produto-sem-foto.svg';

type Row = {
  id: string;
  account_id?: string;
  slug: string;
  name: string;
  tagline: string | null;
  color: string;
  whatsapp: string | null;
  published: boolean;
  headline: string | null;
  about: string | null;
  highlights: { title: string; text: string }[] | null;
  hero_image_url: string | null;
  hero_style: string | null;
  font: string | null;
  store_products: { position: number; products: ProductRow | null }[];
};
type ProductRow = {
  id: string;
  channel: string;
  title: string;
  price: number | null;
  old_price: number | null;
  image_url: string | null;
  affiliate_url: string | null;
  category: string | null;
  commission_pct: number | null;
  external_id?: string | null;
  description?: string | null;
};

const toProduct = (p: ProductRow): Product => ({
  id: p.id,
  title: p.title,
  price: Number(p.price ?? 0),
  oldPrice: p.old_price ? Number(p.old_price) : undefined,
  channel: (CHANNEL_IDS.includes(p.channel as Channel) ? p.channel : 'OUTRO') as Channel,
  category: p.category || 'Outros',
  commissionPct: Number(p.commission_pct ?? 0),
  image: p.image_url || NO_IMAGE,
  tint: '#EEF0F3',
  clicks7d: 0,
  sales7d: 0,
  url: p.affiliate_url || '#',
  description: p.description || undefined,
});

/**
 * Loja pública pelo endereço. Com o banco ligado, lê do Supabase (e cai nas lojas de exemplo
 * quando o endereço é de uma delas); sem banco, usa só as lojas de exemplo. `cache` evita ler duas vezes na mesma página (metadata + página).
 */
export const getPublicStore = cache(async (slug: string): Promise<{ store: Store; products: Product[] } | null> => {
  const db = supabaseAdmin();
  if (!db) {
    const store = storeBySlug(slug);
    return store ? { store, products: productsOf(store) } : null;
  }
  const fields = (extra: string) =>
    `id, account_id, slug, name, tagline, color, whatsapp, published, headline, about, highlights, hero_image_url, hero_style, font, store_products(position, products(id, channel, title, price, old_price, image_url, affiliate_url, category, commission_pct${extra}))`;
  let { data, error } = await db.from('stores').select(fields(', description')).eq('slug', slug).maybeSingle<Row>();
  // Sem a migração 0012 (coluna description), lê do jeito antigo em vez de derrubar a loja.
  if (error?.code === '42703') ({ data, error } = await db.from('stores').select(fields('')).eq('slug', slug).maybeSingle<Row>());
  if (!data) {
    // As lojas de exemplo (link "ver loja de exemplo" da página inicial) continuam abrindo com o banco ligado.
    const demo = storeBySlug(slug);
    return demo ? { store: demo, products: productsOf(demo) } : null;
  }
  const products = (data.store_products ?? [])
    .sort((a, b) => a.position - b.position)
    .map((sp) => sp.products)
    .filter((p): p is ProductRow => Boolean(p))
    .map(toProduct);
  // Cliques dos últimos 7 dias (para "Mais clicados da semana" e a ordem por cliques). Sem isso a loja abre igual.
  if (data.account_id && products.length) {
    const { data: stats } = await db.rpc('product_stats', { p_account: data.account_id, p_days: 7 });
    const clicks = new Map(((stats ?? []) as { product_id: string; clicks: number }[]).map((s) => [s.product_id, Number(s.clicks)]));
    for (const p of products) p.clicks7d = clicks.get(p.id) ?? 0;
  }
  const store: Store = {
    slug: data.slug,
    name: data.name,
    tagline: data.tagline ?? '',
    color: data.color,
    productIds: products.map((p) => p.id),
    published: data.published,
    whatsapp: data.whatsapp ?? undefined,
    headline: data.headline ?? undefined,
    about: data.about ?? undefined,
    highlights: Array.isArray(data.highlights) ? data.highlights : [],
    heroImage: data.hero_image_url ?? undefined,
    heroStyle: isHeroStyle(data.hero_style) ? data.hero_style : undefined,
    font: isStoreFont(data.font) ? data.font : undefined,
  };
  return { store, products };
});

/** Link de afiliado de um produto (para o /r/<id>), e a loja de onde veio o clique. */
export async function getProductTarget(id: string): Promise<string | null> {
  const db = supabaseAdmin();
  if (!db) return null;
  if (!/^[0-9a-f-]{36}$/i.test(id)) return null;
  const { data } = await db.from('products').select('affiliate_url').eq('id', id).maybeSingle<{ affiliate_url: string | null }>();
  return data?.affiliate_url ?? null;
}

/** Lojas no ar com os produtos, para o mapa do site (sitemap.xml). Só com o banco ligado. */
export async function listPublishedForSitemap(): Promise<{ slug: string; updatedAt: string; products: { id: string; title: string }[] }[]> {
  const db = supabaseAdmin();
  if (!db) return [];
  const { data } = await db
    .from('stores')
    .select('slug, updated_at, store_products(products(id, title))')
    .eq('published', true)
    .limit(5000)
    .returns<{ slug: string; updated_at: string | null; store_products: { products: { id: string; title: string } | null }[] }[]>();
  return (data ?? []).map((s) => ({
    slug: s.slug,
    updatedAt: s.updated_at ?? new Date().toISOString(),
    products: (s.store_products ?? []).map((sp) => sp.products).filter((p): p is { id: string; title: string } => Boolean(p)),
  }));
}

/** Produto do banco no formato da tela de criação/edição da loja. */
function toDraft(p: ProductRow) {
  const own = p.channel === 'ESTOQUE_PROPRIO';
  return {
    key: `db-${p.id}`,
    dbId: p.id,
    source: own ? ('own' as const) : ('link' as const),
    channel: (CHANNEL_IDS.includes(p.channel as Channel) ? p.channel : 'OUTRO') as Channel,
    title: p.title,
    price: Number(p.price ?? 0),
    url: own ? undefined : (p.affiliate_url ?? undefined),
    image: p.image_url ?? undefined,
    category: p.category ?? undefined,
    externalId: p.external_id ?? undefined,
    oldPrice: p.old_price ? Number(p.old_price) : undefined,
    commissionPct: p.commission_pct ? Number(p.commission_pct) : undefined,
  };
}

/** Salvos em "Meus produtos" (Em alta, Produtos para afiliar) que ainda não estão em nenhuma loja. */
export async function getSavedProducts(accountId: string): Promise<import('./rules').DraftProduct[]> {
  const db = supabaseAdmin();
  if (!db) return [];
  const { data } = await db
    .from('products')
    .select('id, channel, title, price, old_price, image_url, affiliate_url, category, commission_pct, external_id, store_products(store_id)')
    .eq('account_id', accountId)
    .order('created_at', { ascending: false })
    .limit(500)
    .returns<(ProductRow & { store_products: { store_id: string }[] })[]>();
  return (data ?? []).filter((p) => !p.store_products?.length).map(toDraft);
}

/** Loja da conta para editar (com os produtos no formato da tela). Só com o banco ligado. */
export async function getOwnStoreForEdit(accountId: string, slug: string): Promise<import('./initial').StoreInitial | null> {
  const db = supabaseAdmin();
  if (!db) return null;
  const { data } = await db
    .from('stores')
    .select(
      'slug, name, tagline, color, whatsapp, published, headline, about, highlights, hero_image_url, hero_style, font, store_products(position, products(id, channel, title, price, old_price, image_url, affiliate_url, category, commission_pct, external_id))',
    )
    .eq('slug', slug)
    .eq('account_id', accountId)
    .maybeSingle<Omit<Row, 'id'>>();
  if (!data) return null;
  const products = (data.store_products ?? [])
    .sort((a, b) => a.position - b.position)
    .map((sp) => sp.products)
    .filter((p): p is ProductRow => Boolean(p))
    .map(toDraft);
  return {
    slug: data.slug,
    name: data.name,
    tagline: data.tagline ?? '',
    color: data.color,
    whatsapp: data.whatsapp ? data.whatsapp.replace(/^55/, '') : '',
    headline: data.headline ?? '',
    about: data.about ?? '',
    highlights: Array.isArray(data.highlights) ? data.highlights : [],
    heroImage: data.hero_image_url ?? '',
    heroStyle: isHeroStyle(data.hero_style) ? data.hero_style : undefined,
    font: isStoreFont(data.font) ? data.font : undefined,
    published: data.published,
    products,
  };
}
