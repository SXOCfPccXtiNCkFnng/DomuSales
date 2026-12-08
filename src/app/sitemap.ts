import type { MetadataRoute } from 'next';
import { listPublishedForSitemap } from '@/lib/store/queries';
import { absolute, productPath } from '@/lib/seo';

/** Mapa do site para o Google: a página inicial, cada loja no ar e cada produto dela. */
export const revalidate = 3600;

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const stores = await listPublishedForSitemap();
  return [
    { url: absolute('/'), changeFrequency: 'weekly', priority: 1 },
    { url: absolute('/termos'), changeFrequency: 'yearly', priority: 0.2 },
    { url: absolute('/privacidade'), changeFrequency: 'yearly', priority: 0.2 },
    ...stores.flatMap((s) => [
      { url: absolute(`/${s.slug}`), lastModified: s.updatedAt, changeFrequency: 'daily' as const, priority: 0.8 },
      ...s.products.map((p) => ({ url: absolute(productPath(s, p)), lastModified: s.updatedAt, changeFrequency: 'weekly' as const, priority: 0.6 })),
    ]),
  ];
}
