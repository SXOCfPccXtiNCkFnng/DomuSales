import ProductsView from '@/components/painel/ProductsView';
import { currentAccount } from '@/lib/auth/session';
import { getAccountProducts, getStoresOverview } from '@/lib/painel/queries';
import { getTrendingProducts } from '@/lib/shopee/offers';

export default async function ProdutosPage() {
  const account = await currentAccount();
  const [products, stores, trending] = await Promise.all([
    getAccountProducts(account),
    getStoresOverview(account),
    getTrendingProducts(account),
  ]);
  return (
    <ProductsView
      products={products}
      stores={stores.map((s) => ({ slug: s.slug, name: s.name }))}
      trending={trending.products}
      trendingSource={trending.source}
      demo={!account}
    />
  );
}
