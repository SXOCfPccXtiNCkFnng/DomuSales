import { CHANNEL_LABELS } from '@/lib/channels';
import { brl, isOwn, type Product, type Store } from '@/lib/demo';

/**
 * Google e compartilhamento, sem a pessoa configurar nada: títulos, descrições,
 * endereços canônicos e dados estruturados (schema.org) saem do que ela já preencheu.
 */

export const SITE_URL = (process.env.NEXT_PUBLIC_APP_URL || 'https://sales.domutech.digital').replace(/\/$/, '');

const slug = (s: string) =>
  s
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '')
    .slice(0, 70)
    .replace(/-$/, '');

export const storePath = (s: Pick<Store, 'slug'>) => `/${s.slug}`;
/** /<loja>/p/<id>-<nome-do-produto>: o nome no endereço ajuda no Google. */
export const productPath = (s: Pick<Store, 'slug'>, p: Pick<Product, 'id' | 'title'>) => `/${s.slug}/p/${p.id}-${slug(p.title)}`;
export const absolute = (path: string) => (/^https?:\/\//.test(path) ? path : `${SITE_URL}${path.startsWith('/') ? '' : '/'}${path}`);

/** Tira o id do endereço do produto (uuid do banco ou id curto da demonstração). */
export function productIdFromParam(param: string): string {
  const uuid = param.match(/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}/i);
  return uuid ? uuid[0] : param.split('-')[0];
}

const clip = (t: string, max = 158) => {
  const s = t.replace(/\s+/g, ' ').trim();
  if (s.length <= max) return s;
  const cut = s.slice(0, max - 1);
  return cut.slice(0, cut.lastIndexOf(' ')).replace(/[,;:.\s]+$/, '') + '…';
};

const partnersOf = (products: Product[]) => [...new Set(products.filter((p) => !isOwn(p)).map((p) => CHANNEL_LABELS[p.channel]))];

export function storeTitle(store: Store) {
  const h = store.headline?.trim();
  return h ? `${store.name}: ${h}` : store.name;
}

export function storeDescription(store: Store, products: Product[]) {
  if (store.tagline?.trim()) return clip(store.tagline);
  if (store.about?.trim()) return clip(store.about);
  const partners = partnersOf(products);
  const cats = [...new Set(products.map((p) => p.category).filter((c) => c && c !== 'Outros'))].slice(0, 3);
  return clip(
    `${store.name}: ${products.length} produtos selecionados${cats.length ? ` de ${cats.join(', ').toLowerCase()}` : ''}` +
      (partners.length ? `, com compra direto na ${partners.slice(0, 3).join(', ')}.` : '.'),
  );
}

export function productDescription(store: Store, p: Product) {
  if (p.description) return clip(p.description);
  const price = p.oldPrice ? `por ${brl(p.price)} (de ${brl(p.oldPrice)})` : `por ${brl(p.price)}`;
  const how = isOwn(p) ? 'Pronta entrega: peça pelo WhatsApp.' : `Compra direto na ${CHANNEL_LABELS[p.channel]}.`;
  return clip(`${p.title} ${price}. ${how} Indicado pela ${store.name}.`);
}

/* ---------- Dados estruturados (schema.org) ---------- */

const offer = (store: Store, p: Product) => ({
  '@type': 'Offer',
  url: absolute(productPath(store, p)),
  price: p.price.toFixed(2),
  priceCurrency: 'BRL',
  availability: 'https://schema.org/InStock',
  ...(isOwn(p) ? { seller: { '@type': 'Organization', name: store.name } } : { seller: { '@type': 'Organization', name: CHANNEL_LABELS[p.channel] } }),
});

export const productLd = (store: Store, p: Product) => ({
  '@type': 'Product',
  name: p.title,
  image: [absolute(p.image)],
  description: productDescription(store, p),
  category: p.category,
  offers: offer(store, p),
});

export function storeJsonLd(store: Store, products: Product[]) {
  const url = absolute(storePath(store));
  return {
    '@context': 'https://schema.org',
    '@graph': [
      {
        '@type': 'OnlineStore',
        '@id': `${url}#loja`,
        name: store.name,
        url,
        description: storeDescription(store, products),
        ...(store.heroImage && !store.heroImage.startsWith('data:') ? { image: absolute(store.heroImage) } : {}),
      },
      {
        '@type': 'ItemList',
        name: `Produtos da ${store.name}`,
        itemListElement: products.slice(0, 30).map((p, i) => ({ '@type': 'ListItem', position: i + 1, url: absolute(productPath(store, p)), name: p.title })),
      },
    ],
  };
}

export function productJsonLd(store: Store, p: Product) {
  const storeUrl = absolute(storePath(store));
  return {
    '@context': 'https://schema.org',
    '@graph': [
      productLd(store, p),
      {
        '@type': 'BreadcrumbList',
        itemListElement: [
          { '@type': 'ListItem', position: 1, name: store.name, item: storeUrl },
          ...(p.category && p.category !== 'Outros' ? [{ '@type': 'ListItem', position: 2, name: p.category, item: `${storeUrl}?filtro=${slug(p.category)}` }] : []),
          { '@type': 'ListItem', position: p.category && p.category !== 'Outros' ? 3 : 2, name: p.title, item: absolute(productPath(store, p)) },
        ],
      },
    ],
  };
}

/** JSON dentro de <script>: escapa "<" para ninguém fechar a tag com o nome de um produto. */
export const ldScript = (data: unknown) => JSON.stringify(data).replace(/</g, '\\u003c');
