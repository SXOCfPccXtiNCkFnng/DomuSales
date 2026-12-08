import type { DraftProduct, Highlight } from './rules';
import type { HeroStyle, StoreFont } from './look';
import { isOwn, productsOf, type Store } from '@/lib/demo';

/** Uma loja já criada, no formato da tela de criação (para editar). */
export type StoreInitial = {
  slug: string;
  name: string;
  tagline: string;
  color: string;
  whatsapp: string;
  headline: string;
  about: string;
  highlights: Highlight[];
  heroImage: string;
  heroStyle?: HeroStyle;
  font?: StoreFont;
  published: boolean;
  products: DraftProduct[];
};

/** Loja de exemplo (demonstração) no formato de edição. */
export function initialFromDemo(store: Store): StoreInitial {
  return {
    slug: store.slug,
    name: store.name,
    tagline: store.tagline ?? '',
    color: store.color,
    whatsapp: store.whatsapp ?? '',
    headline: store.headline ?? '',
    about: store.about ?? '',
    highlights: store.highlights ?? [],
    heroImage: store.heroImage ?? '',
    heroStyle: store.heroStyle,
    font: store.font,
    published: store.published,
    products: productsOf(store).map((p) =>
      isOwn(p)
        ? { key: `d-${p.id}`, source: 'own', channel: 'ESTOQUE_PROPRIO', title: p.title, price: p.price, image: p.image, category: p.category }
        : { key: `d-${p.id}`, source: 'catalog', catalogId: p.id, channel: p.channel, title: p.title, price: p.price, image: p.image, category: p.category },
    ),
  };
}
