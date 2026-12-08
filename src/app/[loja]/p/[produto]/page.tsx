import type { Metadata } from 'next';
import { notFound, permanentRedirect } from 'next/navigation';
import ProductPage from '@/components/store/ProductPage';
import { getPublicStore } from '@/lib/store/queries';
import { absolute, ldScript, productDescription, productIdFromParam, productJsonLd, productPath } from '@/lib/seo';

type Props = { params: Promise<{ loja: string; produto: string }> };

async function load(params: Props['params']) {
  const { loja, produto } = await params;
  const found = await getPublicStore(loja);
  if (!found || !found.store.published) return null;
  const id = productIdFromParam(produto);
  const product = found.products.find((p) => p.id === id);
  return product ? { ...found, product, produto } : null;
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const data = await load(params);
  if (!data) return { title: 'Produto não encontrado', robots: { index: false } };
  const { store, product: p } = data;
  const title = `${p.title} | ${store.name}`;
  const description = productDescription(store, p);
  const url = absolute(productPath(store, p));
  const image = p.image.startsWith('data:') ? undefined : absolute(p.image);
  return {
    title: { absolute: title },
    description,
    alternates: { canonical: url },
    icons: { icon: '/logo-domu.png' },
    openGraph: { type: 'website', locale: 'pt_BR', url, siteName: store.name, title, description, images: image ? [image] : undefined },
    twitter: { card: 'summary_large_image', title, description, images: image ? [image] : undefined },
    robots: store.demo ? { index: false, follow: true } : { index: true, follow: true },
  };
}

/** Página de um produto: sales.domutech.digital/<loja>/p/<id>-<nome-do-produto>. */
export default async function Page({ params }: Props) {
  const data = await load(params);
  if (!data) notFound();
  const { store, product, products, produto } = data;
  // Nome do produto mudou (ou link antigo): manda para o endereço certo, sem duplicar no Google.
  const right = productPath(store, product).split('/p/')[1];
  if (decodeURIComponent(produto) !== right) permanentRedirect(productPath(store, product));
  return (
    <>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: ldScript(productJsonLd(store, product)) }} />
      <ProductPage store={store} product={product} products={products} />
    </>
  );
}
