import 'server-only';
import { unstable_cache } from 'next/cache';
import type { Product } from '@/lib/demo';
import type { Account } from '@/lib/auth/session';
import { TRENDING } from '@/lib/demo';
import { loadShopeeCreds } from './creds';
import { fetchOffers, type OfferSort, type ShopeeOffer } from './affiliate';

/** Converte ofertas da API no formato da vitrine "Em alta". */
function toProducts(offers: ShopeeOffer[]): Product[] {
  return offers.map((o) => ({
    id: `shopee-${o.itemId || o.offerLink}`,
    title: o.title,
    price: o.price,
    oldPrice: o.oldPrice,
    channel: 'SHOPEE' as const,
    category: o.shopName || 'Shopee',
    commissionPct: o.commissionPct,
    image: o.image || '/produto-sem-foto.svg',
    tint: '#F5F5F5',
    clicks7d: 0,
    sales7d: o.sales,
    url: o.offerLink,
  }));
}

export const OFFER_SORTS: { id: OfferSort; label: string }[] = [
  { id: 'vendidos', label: 'Mais vendidos' },
  { id: 'comissao', label: 'Maior comissão' },
  { id: 'menor-preco', label: 'Menor preço' },
  { id: 'relevancia', label: 'Mais relevantes' },
];
export const isOfferSort = (v: unknown): v is OfferSort => OFFER_SORTS.some((s) => s.id === v);

/**
 * A lista fica guardada 30 minutos por conta + busca + ordem: a Shopee limita as consultas e
 * a tela abre na hora. As chaves são lidas dentro (não entram na chave do cache).
 */
const cachedOffers = unstable_cache(
  async (accountId: string, keyword: string, sort: OfferSort, page: number): Promise<{ products: Product[]; error: string | null; connected: boolean }> => {
    const creds = await loadShopeeCreds(accountId);
    if (!creds) return { products: [], error: null, connected: false };
    try {
      const offers = await fetchOffers(creds, { keyword, sort, page, limit: 30 });
      return { products: toProducts(offers), error: null, connected: true };
    } catch (e) {
      // Erro não é guardado por muito tempo: a tela mostra o motivo e tenta de novo depois.
      throw new Error(e instanceof Error ? e.message : 'Falha na Shopee');
    }
  },
  ['shopee-offers-v2'],
  { revalidate: 1800, tags: ['shopee-offers'] },
);

/**
 * Produtos em alta para o painel.
 * Conta com Shopee conectada: ofertas reais com link afiliado dela (busca e ordem opcionais).
 * Sem banco / demonstração: lista de exemplo.
 * Conta real sem conexão: lista vazia (a tela pede para conectar).
 */
export async function getTrendingProducts(
  account: Account | null,
  opts: { keyword?: string; sort?: OfferSort; page?: number } = {},
): Promise<{ products: Product[]; source: 'shopee' | 'demo' | 'none'; error?: string }> {
  if (!account) return { products: TRENDING, source: 'demo' };
  const keyword = (opts.keyword ?? '').trim().slice(0, 80).toLowerCase();
  const sort = opts.sort ?? (keyword ? 'relevancia' : 'vendidos');
  try {
    const r = await cachedOffers(account.id, keyword, sort, Math.max(1, opts.page ?? 1));
    if (!r.connected) return { products: [], source: 'none' };
    return { products: r.products, source: 'shopee' };
  } catch (e) {
    // Conta já conectada: não manda de volta para "conectar".
    return { products: [], source: 'shopee', error: e instanceof Error ? e.message : 'A Shopee não respondeu agora.' };
  }
}
