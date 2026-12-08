import 'server-only';
import type { Product } from '@/lib/demo';
import type { Account } from '@/lib/auth/session';
import { TRENDING } from '@/lib/demo';
import { loadShopeeCreds } from './creds';
import { fetchTopOffers } from './affiliate';

/** Converte ofertas da API no formato da vitrine "Em alta". */
function toProducts(offers: Awaited<ReturnType<typeof fetchTopOffers>>): Product[] {
  return offers.map((o) => ({
    id: `shopee-${o.itemId || o.offerLink}`,
    title: o.title,
    price: o.price,
    oldPrice: o.oldPrice,
    channel: 'SHOPEE' as const,
    category: o.shopName || 'Shopee',
    commissionPct: o.commissionPct,
    image: o.image || '/produtos/fone.webp',
    tint: '#EE4D2D',
    clicks7d: 0,
    sales7d: o.sales,
    url: o.offerLink,
  }));
}

/**
 * Produtos em alta para o painel.
 * Conta com Shopee conectada: ofertas reais com link afiliado dela.
 * Sem banco / demonstração: lista de exemplo.
 * Conta real sem conexão: lista vazia (a tela pede para conectar).
 */
export async function getTrendingProducts(account: Account | null): Promise<{ products: Product[]; source: 'shopee' | 'demo' | 'none' }> {
  if (!account) return { products: TRENDING, source: 'demo' };

  const creds = await loadShopeeCreds(account.id);
  if (!creds) return { products: [], source: 'none' };

  try {
    const offers = await fetchTopOffers(creds, 24);
    return { products: toProducts(offers), source: 'shopee' };
  } catch {
    // Conta já conectada: não manda de volta para "conectar".
    return { products: [], source: 'shopee' };
  }
}
