import ProductsView from '@/components/painel/ProductsView';
import { currentAccount } from '@/lib/auth/session';
import { TRENDING } from '@/lib/demo';
import { getAccountProducts, getStoresOverview } from '@/lib/painel/queries';

export default async function ProdutosPage() {
  const account = await currentAccount();
  const [products, stores] = await Promise.all([getAccountProducts(account), getStoresOverview(account)]);
  return (
    <ProductsView
      products={products}
      stores={stores.map((s) => ({ slug: s.slug, name: s.name }))}
      // O catálogo "Em alta" ainda é de exemplo: no modo real chega com as integrações dos programas.
      trending={account ? [] : TRENDING}
      demo={!account}
    />
  );
}
