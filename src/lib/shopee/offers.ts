import 'server-only';
import { unstable_cache } from 'next/cache';
import type { Product } from '@/lib/demo';
import type { Account } from '@/lib/auth/session';
import { TRENDING } from '@/lib/demo';
import { loadShopeeCreds, loadShopeeId, platformShopeeCreds } from './creds';
import { withShopeeId } from '@/lib/links/shopee-tag';
import { fetchOffers, type OfferSort, type ShopeeOffer } from './affiliate';

/**
 * Converte ofertas da API no formato da vitrine "Em alta".
 * affiliate = true: link de afiliado da própria pessoa (conta conectada).
 * affiliate = false: link comum do produto (lido com a chave da Domu, que nunca gera link).
 */
function toProducts(offers: ShopeeOffer[], affiliate: boolean): Product[] {
  return offers
    .map((o) => ({
      id: `shopee-${o.itemId || o.offerLink}`,
      title: o.title,
      price: o.price,
      oldPrice: o.oldPrice,
      channel: 'SHOPEE' as const,
      category: o.shopName || 'Shopee',
      seller: o.shopName || undefined,
      commissionPct: o.commissionPct,
      image: o.image || '/produto-sem-foto.svg',
      tint: '#F5F5F5',
      clicks7d: 0,
      sales7d: o.sales,
      url: affiliate ? o.offerLink : o.productLink || (o.shopId && o.itemId ? `https://shopee.com.br/product/${o.shopId}/${o.itemId}` : ''),
      externalId: o.shopId && o.itemId ? `${o.shopId}:${o.itemId}` : undefined,
    }))
    .filter((p) => p.url);
}

export const OFFER_SORTS: { id: OfferSort; label: string }[] = [
  { id: 'vendidos', label: 'Mais vendidos' },
  { id: 'comissao', label: 'Maior comissão' },
  { id: 'menor-preco', label: 'Menor preço' },
  { id: 'relevancia', label: 'Mais relevantes' },
];
export const isOfferSort = (v: unknown): v is OfferSort => OFFER_SORTS.some((s) => s.id === v);

type OffersResult = { products: Product[]; connected: boolean };

/**
 * A lista fica guardada 30 minutos por conta + busca + ordem: a Shopee limita as consultas e
 * a tela abre na hora. As chaves são lidas dentro (não entram na chave do cache).
 */
const cachedOffers = unstable_cache(
  async (accountId: string, keyword: string, sort: OfferSort, page: number): Promise<OffersResult> => {
    const creds = await loadShopeeCreds(accountId);
    if (!creds) return { products: [], connected: false };
    const offers = await fetchOffers(creds, { keyword, sort, page, limit: 30 });
    return { products: toProducts(offers, true), connected: true };
  },
  ['shopee-offers-v4'],
  { revalidate: 1800, tags: ['shopee-offers'] },
);

/** Mesma lista, lida com a chave da Domu, igual para todo mundo que ainda não conectou. */
const cachedPlatformOffers = unstable_cache(
  async (keyword: string, sort: OfferSort, page: number): Promise<Product[]> => {
    const creds = platformShopeeCreds();
    if (!creds) return [];
    const offers = await fetchOffers(creds, { keyword, sort, page, limit: 30 });
    return toProducts(offers, false);
  },
  ['shopee-platform-offers-v2'],
  { revalidate: 1800, tags: ['shopee-offers'] },
);

export type TrendingResult = {
  products: Product[];
  source: 'shopee' | 'demo' | 'none';
  /** false: produtos com link comum (a pessoa ainda não conectou a conta dela). */
  affiliate: boolean;
  error?: string;
};

/**
 * Produtos em alta para o painel.
 * Conta com Shopee conectada: ofertas reais com o link de afiliado dela.
 * Sem conexão, mas com a chave da Domu: as mesmas ofertas com link comum (troca sozinho ao conectar).
 * Sem banco / demonstração: lista de exemplo. Sem nada: lista vazia (a tela pede para conectar).
 */
export async function getTrendingProducts(account: Account | null, opts: { keyword?: string; sort?: OfferSort; page?: number } = {}): Promise<TrendingResult> {
  if (!account) return { products: TRENDING, source: 'demo', affiliate: true };
  const keyword = (opts.keyword ?? '').trim().slice(0, 80).toLowerCase();
  const sort = opts.sort ?? (keyword ? 'relevancia' : 'vendidos');
  const page = Math.max(1, opts.page ?? 1);
  try {
    const r = await cachedOffers(account.id, keyword, sort, page);
    if (r.connected) return { products: r.products, source: 'shopee', affiliate: true };
  } catch (e) {
    // Conta já conectada: não manda de volta para "conectar".
    return { products: [], source: 'shopee', affiliate: true, error: e instanceof Error ? e.message : 'A Shopee não respondeu agora.' };
  }
  if (!platformShopeeCreds()) return { products: [], source: 'none', affiliate: false };
  try {
    const [products, id] = await Promise.all([cachedPlatformOffers(keyword, sort, page), loadShopeeId(account.id)]);
    // ID de afiliado salvo pelo link colado: os links já saem com a comissão da pessoa.
    if (id) return { products: products.map((p) => ({ ...p, url: withShopeeId(p.url, id) ?? p.url })), source: 'shopee', affiliate: true };
    return { products, source: 'shopee', affiliate: false };
  } catch (e) {
    return { products: [], source: 'shopee', affiliate: false, error: e instanceof Error ? e.message : 'A Shopee não respondeu agora.' };
  }
}
