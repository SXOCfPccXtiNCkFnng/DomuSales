import ProductsView from '@/components/painel/ProductsView';
import { currentAccount } from '@/lib/auth/session';
import { getAccountProducts, getStoresOverview } from '@/lib/painel/queries';
import { getCatalogProducts, getTrendingProducts, isOfferSort, OFFER_SORTS } from '@/lib/shopee/offers';
import { suggestSearches } from '@/lib/painel/suggest';
import { getSellerState } from '@/lib/seller/queries';

export default async function ProdutosPage({
  searchParams,
}: {
  searchParams: Promise<{ busca?: string; ordem?: string; aba?: string; origem?: string; ml?: string; shopee?: string; pagina?: string }>;
}) {
  const sp = await searchParams;
  const keyword = (sp.busca ?? '').trim().slice(0, 80);
  const sort = isOfferSort(sp.ordem) ? sp.ordem : undefined;
  const account = await currentAccount();
  const [products, stores, trending, ml, shopeeShop] = await Promise.all([
    getAccountProducts(account),
    getStoresOverview(account),
    getTrendingProducts(account, { keyword, sort }),
    getSellerState(account, 'MERCADO_LIVRE'),
    getSellerState(account, 'SHOPEE'),
  ]);
  // Lista completa da Shopee: só quando a aba está aberta (uma página por vez).
  const catalog = sp.aba === 'afiliar' ? await getCatalogProducts(account, { keyword, sort, page: Number(sp.pagina) || 1 }) : null;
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
      initialTab={sp.aba === 'afiliar' ? 'afiliar' : sp.aba === 'alta' || keyword ? 'alta' : undefined}
      catalog={catalog}
      demo={!account}
      sellers={[ml, shopeeShop]}
      initialOrigin={sp.origem === 'ml' || sp.origem === 'shopee' || sp.origem === 'meus' ? sp.origem : undefined}
      sellerNotice={{ ml: sp.ml?.slice(0, 20), shopee: sp.shopee?.slice(0, 20) }}
      aiDescribe={Boolean(process.env.GEMINI_API_KEY)}
    />
  );
}
