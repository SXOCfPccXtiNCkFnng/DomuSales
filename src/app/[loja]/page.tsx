import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import StorePaused from '@/components/store/StorePaused';
import StoreView from '@/components/store/StoreView';
import { DEMO_STORES } from '@/lib/demo';
import { getPublicStore } from '@/lib/store/queries';
import { absolute, ldScript, storeDescription, storeJsonLd, storePath, storeTitle } from '@/lib/seo';

type Props = { params: Promise<{ loja: string }>; searchParams: Promise<{ q?: string; filtro?: string; ordem?: string; pagina?: string }> };

export function generateStaticParams() {
  return DEMO_STORES.filter((s) => s.published).map((s) => ({ loja: s.slug }));
}

export async function generateMetadata({ params }: Pick<Props, 'params'>): Promise<Metadata> {
  const { loja } = await params;
  const found = await getPublicStore(loja);
  if (!found) return { title: 'Loja não encontrada', robots: { index: false } };
  if (!found.store.published) return { title: { absolute: `${found.store.name} · fora do ar` }, robots: { index: false } };
  const { store, products } = found;
  const title = storeTitle(store);
  const description = storeDescription(store, products);
  const url = absolute(storePath(store));
  return {
    // Título sem o "· Domu Sales": a loja é da pessoa.
    title: { absolute: title },
    description,
    // Filtros e buscas apontam para a página principal (sem conteúdo repetido no Google).
    alternates: { canonical: url },
    icons: { icon: '/logo-domu.png' },
    openGraph: { type: 'website', locale: 'pt_BR', url, siteName: store.name, title, description },
    twitter: { card: 'summary_large_image', title, description },
    // A loja de exemplo não deve aparecer no Google.
    robots: store.demo ? { index: false, follow: true } : { index: true, follow: true },
  };
}

/** A vitrine pública da loja: sales.domutech.digital/<nome-da-loja>. */
export default async function StorePage({ params, searchParams }: Props) {
  const { loja } = await params;
  const { q = '', filtro = '', ordem = '', pagina = '' } = await searchParams;
  const found = await getPublicStore(loja);
  if (!found) notFound();
  if (!found.store.published) return <StorePaused name={found.store.name} color={found.store.color} />;
  return (
    <>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: ldScript(storeJsonLd(found.store, found.products)) }} />
      <StoreView store={found.store} products={found.products} q={q} filtro={filtro} ordem={ordem} pagina={Number(pagina) || 1} />
    </>
  );
}
