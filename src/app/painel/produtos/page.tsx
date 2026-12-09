import ProductsView from '@/components/painel/ProductsView';
import { currentAccount } from '@/lib/auth/session';
import { getAccountProducts, getStoresOverview } from '@/lib/painel/queries';
import { getTrendingProducts, isOfferSort, OFFER_SORTS } from '@/lib/shopee/offers';
import { suggestSearches } from '@/lib/painel/suggest';

export default async function ProdutosPage({ searchParams }: { searchParams: Promise<{ busca?: string; ordem?: string; aba?: string }> }) {
  const sp = await searchParams;
  const keyword = (sp.busca ?? '').trim().slice(0, 80);
  const sort = isOfferSort(sp.ordem) ? sp.ordem : undefined;
  const account = await currentAccount();
  const [products, stores, trending] = await Promise.all([getAccountProducts(account), getStoresOverview(account), getTrendingProducts(account, { keyword, sort })]);
  return (
    <ProductsView
      products={products}
      stores={stores.map((s) => ({ slug: s.slug, name: s.name }))}
      trending={trending.products}
      trendingSource={trending.source}
      trendingError={trending.error}
      trendingAffiliate={trending.affiliate}
      search={{
        keyword,
        sort: sort ?? (keyword ? 'relevancia' : 'vendidos'),
        sorts: OFFER_SORTS,
        suggestions: suggestSearches(
          products,
          stores.map((s) => s.name),
        ),
      }}
      initialTab={sp.aba === 'alta' || keyword ? 'alta' : undefined}
      demo={!account}
    />
  );
}
