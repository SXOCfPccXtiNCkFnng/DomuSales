import Image from 'next/image';
import Link from 'next/link';
import { ArrowLeft, ArrowRight, ArrowUpRight, MessageCircle, Search } from 'lucide-react';
import { CHANNEL_LABELS } from '@/lib/channels';
import { fontSet } from './fonts';
import { buildFilters, type StoreFilter } from '@/lib/store/filters';
import { productPath } from '@/lib/seo';
import { ProductThumb } from '@/components/brand';
import { brl, isOwn, type Product, type Store } from '@/lib/demo';
import { clickHref } from '@/lib/track';
import VisitBeacon from './VisitBeacon';
import { AddToOrder, OrderBar } from './OrderCart';
import { backgroundCredit } from '@/lib/store/themes';

/**
 * A vitrine da loja. Usada na página pública (/<loja>) e na prévia da criação de loja
 * (preview: sem links de verdade, nada sai da tela).
 */

export const discount = (p: Product) => (p.oldPrice ? Math.round((1 - p.price / p.oldPrice) * 100) : 0);

/** Iniciais para fallback (2 letras). Preferir StoreMark na interface. */
export const initials = (name: string) => {
  const words = name.trim().split(/\s+/).filter(Boolean);
  if (words.length >= 2)
    return words
      .slice(0, 2)
      .map((w) => w[0])
      .join('')
      .toUpperCase();
  const w = words[0] || '?';
  return (w.length >= 2 ? w.slice(0, 2) : w).toUpperCase();
};

/**
 * Marca da loja no topo: nome curto vira o próprio ícone; nome longo vira
 * monograma de 2 letras (em vez de um quadrado com uma letra só).
 */
export function StoreMark({ name, color, size = 'md', className = '' }: { name: string; color: string; size?: 'sm' | 'md' | 'lg'; className?: string }) {
  const trimmed = name.trim() || 'Loja';
  const words = trimmed.split(/\s+/).filter(Boolean);
  const shortWord = words.length === 1 && trimmed.length <= 12;
  const box = { sm: 'h-8 min-w-8 px-1.5 text-[11px]', md: 'h-9 min-w-9 px-2 text-xs', lg: 'h-11 min-w-11 px-2.5 text-sm' }[size];
  const label = shortWord ? trimmed : initials(trimmed);
  return (
    <span
      className={`inline-flex shrink-0 items-center justify-center rounded-lg font-display font-extrabold tracking-tight text-white shadow-[inset_0_1px_0_rgb(255_255_255/0.18)] ${box} ${shortWord ? 'max-w-[10rem] truncate' : ''} ${className}`}
      style={{ background: `linear-gradient(145deg, ${color} 0%, ${color}cc 100%)` }}
      aria-hidden
    >
      {label}
    </span>
  );
}

/** Se a marca já mostra o nome inteiro, não repetir o texto ao lado. */
export const markShowsFullName = (name: string) => {
  const trimmed = name.trim();
  const words = trimmed.split(/\s+/).filter(Boolean);
  return words.length === 1 && trimmed.length > 0 && trimmed.length <= 12;
};

export const slugify = (s: string) =>
  s
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-');

/** Link do pedido no WhatsApp da loja, já com o nome do produto na mensagem. */
export const orderLink = (store: Store, p: Product) =>
  `https://wa.me/${store.whatsapp ?? ''}?text=${encodeURIComponent(`Olá! Quero pedir: ${p.title} (${brl(p.price)}), que vi na ${store.name}.`)}`;

/** Última palavra em itálico (o destaque de título da marca). */
export function Accent({ text, className = '' }: { text: string; className?: string }) {
  const words = text.trim().split(/\s+/);
  const last = words.pop();
  return (
    <>
      {words.length > 0 && <>{words.join(' ')} </>}
      <span className={`store-accent text-[1.08em] ${className}`}>{last}</span>
    </>
  );
}

/** Largura da loja: usa a tela toda, com margem pequena (como as lojas grandes). */
export const WRAP = 'mx-auto w-full max-w-[1480px] px-4 sm:px-6 lg:px-10';

export function ProductCard({ p, store, preview }: { p: Product; store: Store; preview?: boolean }) {
  const off = discount(p);
  const own = isOwn(p);
  // Produto de loja parceira: o cartão inteiro leva direto para a oferta (é o clique que dá comissão).
  // Produto próprio: abre a página do produto, e o botão põe no pedido.
  const href = preview ? undefined : own ? productPath(store, p) : clickHref(p.id, store.slug, 'vitrine');
  return (
    <div className="group flex h-full min-w-0 flex-col overflow-hidden rounded-xl bg-white shadow-[0_1px_2px_rgb(15_23_42/0.06)] transition duration-300 hover:-translate-y-0.5 hover:shadow-lift">
      <a
        href={href}
        target={own ? undefined : '_blank'}
        rel={own ? undefined : 'nofollow sponsored noopener'}
        className="flex flex-1 cursor-pointer flex-col focus-visible:outline-offset-[-4px]"
      >
        <div className="relative overflow-hidden">
          <ProductThumb product={p} className="aspect-square rounded-none" sizes="(max-width: 640px) 50vw, (max-width: 1024px) 33vw, (max-width: 1280px) 25vw, 20vw" />
          {off > 0 && <span className="absolute left-2.5 top-2.5 rounded-md bg-domu-navy px-2 py-1 text-[11px] font-bold text-white">-{off}%</span>}
          {own && (
            <span className="absolute right-2.5 top-2.5 inline-flex items-center gap-1 rounded-md bg-white px-2 py-1 text-[10px] font-semibold text-emerald-700">
              <span className="h-1.5 w-1.5 rounded-full bg-emerald-500" /> Pronta entrega
            </span>
          )}
        </div>
        <div className="flex flex-1 flex-col p-3 sm:p-4">
          <p className="text-[11px] font-medium uppercase tracking-wide text-slate-400">{own ? store.name : CHANNEL_LABELS[p.channel]}</p>
          <p className="mt-1 line-clamp-2 text-[14px] font-medium leading-snug text-slate-800 sm:text-[15px]">{p.title}</p>
          <div className="mt-auto flex items-end justify-between gap-2 pt-3">
            <div className="min-w-0">
              {p.oldPrice && <p className="text-xs text-slate-400 line-through">{brl(p.oldPrice)}</p>}
              <p className="font-display text-[17px] font-bold leading-tight text-domu-navy sm:text-lg">{brl(p.price)}</p>
            </div>
            {!own && (
              <span
                aria-hidden
                className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg text-white transition duration-200 group-hover:-translate-y-px group-hover:brightness-110"
                style={{ background: store.color }}
              >
                <ArrowUpRight className="h-4 w-4" />
              </span>
            )}
          </div>
        </div>
      </a>
      {own && (
        <div className="-mt-1 px-3 pb-3 sm:px-4 sm:pb-4">
          {!preview && (store.whatsapp || store.demo) ? (
            <AddToOrder slug={store.slug} product={{ id: p.id, title: p.title, price: p.price }} />
          ) : (
            <a
              href={preview ? undefined : orderLink(store, p)}
              target="_blank"
              rel="noopener"
              className="mt-3 flex min-h-[44px] cursor-pointer items-center justify-center gap-1.5 rounded-lg bg-[#25D366] text-[13px] font-semibold text-white transition duration-200 hover:bg-[#1EBE5A] active:scale-[.98]"
            >
              <MessageCircle className="h-4 w-4" aria-hidden /> {preview ? 'Adicionar ao pedido' : 'Pedir no WhatsApp'}
            </a>
          )}
        </div>
      )}
    </div>
  );
}

const TILE_COLS: Record<number, string> = { 3: 'lg:grid-cols-3', 4: 'lg:grid-cols-4', 5: 'lg:grid-cols-5', 6: 'lg:grid-cols-6' };

/** Grade de produtos: 2 colunas no celular, até 5 em tela grande. */
const GRID = 'grid grid-cols-2 gap-2.5 sm:grid-cols-3 sm:gap-4 lg:grid-cols-4 xl:grid-cols-5';

/**
 * Topo fixo da loja: marca, categorias, busca e WhatsApp. Igual na vitrine e na página do produto.
 * `filters` são os filtros de categoria (o de preço fica na lista de produtos).
 */
export function StoreHeader({ store, filters, q = '', preview = false }: { store: Store; filters: StoreFilter[]; q?: string; preview?: boolean }) {
  const base = `/${store.slug}`;
  const nav = (href: string) => (preview ? undefined : href);
  const search = (id: string, extra: string) => (
    <form
      action={nav(`${base}#produtos`)}
      method="get"
      role="search"
      className={`flex h-10 items-center gap-2 rounded-lg bg-slate-100 px-3 text-slate-700 focus-within:bg-white focus-within:ring-2 ${extra}`}
    >
      <Search className="h-4 w-4 shrink-0 text-slate-400" aria-hidden />
      <label htmlFor={id} className="sr-only">
        Buscar produto
      </label>
      <input id={id} name="q" defaultValue={q} placeholder="Buscar produto" readOnly={preview} className="h-full w-full min-w-0 bg-transparent text-sm outline-none" />
    </form>
  );
  return (
    <div className="sticky top-0 z-30 border-b border-slate-200/80 bg-white/95 backdrop-blur" style={{ ['--tw-ring-color' as string]: store.color }}>
      <div className={`${WRAP} flex h-16 items-center gap-4 lg:gap-8`}>
        {/* O nome da loja é a marca: grande, na fonte dos títulos, e volta para o início. */}
        <a href={nav(base)} aria-label={`${store.name}: início`} className="flex min-h-[44px] min-w-0 shrink items-center">
          <span className="store-head truncate text-[1.45rem] leading-none text-domu-navy sm:text-[1.7rem] lg:max-w-[22rem]">
            <Accent text={store.name} className="text-domu-navy" />
          </span>
        </a>
        {filters.length > 0 && (
          <nav aria-label="Categorias" className="hidden min-w-0 flex-1 items-center gap-1 overflow-hidden lg:flex">
            {filters.slice(0, 6).map((k) => (
              <a
                key={k.id}
                href={nav(`${base}?filtro=${k.id}#produtos`)}
                className="flex min-h-[40px] shrink-0 items-center rounded-md px-3 text-sm font-medium text-slate-600 transition hover:bg-slate-100 hover:text-domu-navy"
              >
                {k.label}
              </a>
            ))}
          </nav>
        )}
        <div className="ml-auto flex items-center gap-2">
          {search('busca', 'hidden w-56 md:flex xl:w-72')}
          {store.whatsapp && (
            <a
              href={preview ? undefined : `https://wa.me/${store.whatsapp}?text=${encodeURIComponent(`Olá! Vi a ${store.name} e queria falar com você.`)}`}
              target="_blank"
              rel="noopener"
              aria-label="Falar no WhatsApp"
              className="flex min-h-[40px] items-center gap-1.5 rounded-lg bg-domu-navy px-3 text-sm font-semibold text-white transition hover:bg-domu-navy-2 active:scale-[.98]"
            >
              <MessageCircle className="h-4 w-4" aria-hidden /> <span className="hidden sm:inline">WhatsApp</span>
            </a>
          )}
        </div>
      </div>
      {/* No celular a busca fica numa linha só dela, como nos apps de compra. */}
      <div className={`${WRAP} pb-3 md:hidden`}>{search('busca-celular', 'flex w-full')}</div>
    </div>
  );
}

/** Texto do topo (nome, frase e botão), igual nos três estilos. */
function HeroText({
  store,
  title,
  count,
  preview,
  center = false,
  light = false,
}: {
  store: Store;
  title: string;
  count: number;
  preview: boolean;
  center?: boolean;
  light?: boolean;
}) {
  const c = store.color;
  return (
    <>
      <h1
        className={`store-head text-balance leading-[1.02] ${light ? 'text-domu-navy' : ''}`}
        style={{ fontSize: `calc(clamp(2.4rem, 5vw, ${center ? '4.4rem' : '4rem'}) * var(--store-head-scale, 1))` }}
      >
        <Accent text={title} className={light ? '' : 'text-white/90'} />
      </h1>
      {store.tagline && <p className={`mt-5 max-w-lg text-lg leading-relaxed ${light ? 'text-slate-600' : 'text-white/80'} ${center ? 'mx-auto' : ''}`}>{store.tagline}</p>}
      {count > 0 && (
        <div className={`mt-8 flex flex-wrap items-center gap-x-5 gap-y-3 ${center ? 'justify-center' : ''}`}>
          <a
            href={preview ? undefined : '#produtos'}
            className="group/cta inline-flex min-h-[52px] items-center gap-2 rounded-lg px-6 text-[15px] font-semibold text-white transition hover:-translate-y-px hover:brightness-110 active:translate-y-0 active:scale-[.98]"
            style={{ background: c }}
          >
            Ver os produtos <ArrowRight className="h-4 w-4 transition-transform group-hover/cta:translate-x-0.5" aria-hidden />
          </a>
          <span className={`text-sm ${light ? 'text-slate-500' : 'text-white/65'}`}>
            {count} {count === 1 ? 'produto escolhido' : 'produtos escolhidos'}
          </span>
        </div>
      )}
    </>
  );
}

/** Ordens da lista de produtos (?ordem=). */
const SORTS: { id: string; label: string; apply: (list: Product[]) => Product[] }[] = [
  { id: '', label: 'Relevância', apply: (l) => l },
  { id: 'menor-preco', label: 'Menor preço', apply: (l) => [...l].sort((a, b) => a.price - b.price) },
  { id: 'maior-desconto', label: 'Maior desconto', apply: (l) => [...l].sort((a, b) => discount(b) - discount(a)) },
  { id: 'mais-clicados', label: 'Mais clicados', apply: (l) => [...l].sort((a, b) => b.clicks7d - a.clicks7d) },
];

/** Produto com foto de verdade (não a imagem de "sem foto"). */
const hasPhoto = (p: Product) => Boolean(p.image) && p.image !== '/produto-sem-foto.svg';

/** Fileira de produtos: no celular desliza para o lado; em tela grande, 5 lado a lado. */
export function ProductRow({ id, title, items, store, preview }: { id: string; title: string; items: Product[]; store: Store; preview: boolean }) {
  return (
    <section aria-labelledby={id} className="pt-14">
      <h2 id={id} className="store-head text-2xl text-domu-navy sm:text-3xl">
        {title}
      </h2>
      <div className="-mx-4 mt-6 flex snap-x snap-mandatory gap-3 overflow-x-auto px-4 pb-2 [scrollbar-width:none] sm:-mx-6 sm:gap-4 sm:px-6 lg:mx-0 lg:grid lg:grid-cols-5 lg:overflow-visible lg:px-0 lg:pb-0">
        {items.map((p) => (
          <div key={p.id} className="w-[44%] shrink-0 snap-start sm:w-[30%] lg:w-auto">
            <ProductCard p={p} store={store} preview={preview} />
          </div>
        ))}
      </div>
    </section>
  );
}

/**
 * Topo quando a pessoa não enviou foto: fundo claro na cor da loja e os produtos dela em destaque
 * (um grande e dois menores, com o preço), em vez de uma foto genérica.
 */
function ShowcaseHero({ store, title, items, count, preview, center }: { store: Store; title: string; items: Product[]; count: number; preview: boolean; center: boolean }) {
  const c = store.color;
  return (
    <header className="relative isolate overflow-hidden bg-white text-domu-navy">
      <div aria-hidden className="absolute inset-0 -z-10" style={{ background: `linear-gradient(180deg, ${c}14, ${c}05)` }} />
      <div className={`${WRAP} grid items-center gap-10 py-10 lg:grid-cols-[1fr_1.05fr] lg:gap-14 lg:py-14`}>
        <div className={`max-w-xl ${center ? 'lg:mx-auto lg:text-center' : ''}`}>
          <HeroText store={store} title={title} count={count} preview={preview} light center={center} />
        </div>
        <div className="grid grid-cols-3 gap-3 lg:h-[460px] lg:grid-cols-2 lg:grid-rows-2 lg:gap-4">
          {items.map((p, i) => (
            <a
              key={p.id}
              href={preview ? undefined : isOwn(p) ? productPath(store, p) : clickHref(p.id, store.slug, 'destaque')}
              target={isOwn(p) ? undefined : '_blank'}
              rel={isOwn(p) ? undefined : 'nofollow sponsored noopener'}
              className={`group relative block aspect-square overflow-hidden rounded-xl bg-white shadow-card transition duration-300 hover:-translate-y-0.5 hover:shadow-lift lg:aspect-auto ${i === 0 ? 'lg:row-span-2' : ''}`}
            >
              <ProductThumb product={p} className="h-full w-full rounded-none" sizes={i === 0 ? '(max-width: 1024px) 33vw, 28vw' : '(max-width: 1024px) 33vw, 14vw'} priority />
              <span className="absolute bottom-2 left-2 rounded-md bg-white/95 px-2 py-1 text-xs font-bold text-domu-navy shadow-sm sm:bottom-3 sm:left-3 sm:px-2.5 sm:py-1.5 sm:text-sm">
                {brl(p.price)}
              </span>
            </a>
          ))}
        </div>
      </div>
    </header>
  );
}

export default function StoreView({
  store,
  products,
  q = '',
  filtro = '',
  ordem = '',
  preview = false,
}: {
  store: Store;
  products: Product[];
  q?: string;
  /** Filtro ativo (id de lib/store/filters.ts). */
  filtro?: string;
  /** Ordem da lista (id de SORTS). */
  ordem?: string;
  preview?: boolean;
}) {
  const featured = products.length ? products.reduce((a, b) => (discount(b) > discount(a) ? b : a), products[0]) : undefined;
  const collage = products.filter((p) => p.id !== featured?.id).slice(0, 3);
  const filters = buildFilters(products);
  const active = filters.find((f) => f.id === filtro);
  // No topo só entram categorias; faixa de preço fica na lista de produtos.
  const catFilters = filters.filter((f) => f.kind !== 'preco');
  const term = slugify(q.trim());
  const hasClicks = products.some((p) => p.clicks7d > 0);
  const sorts = SORTS.filter((s) => s.id !== 'mais-clicados' || hasClicks);
  const sort = sorts.find((s) => s.id === ordem) ?? sorts[0];
  const shown = sort.apply(products.filter((p) => (!active || active.test(p)) && (!term || slugify(p.title).includes(term))));
  const browsing = !q && !active;
  // Link de ordem mantendo a busca e o filtro.
  const sortHref = (id: string) => {
    const sp = new URLSearchParams();
    if (q) sp.set('q', q);
    if (active) sp.set('filtro', active.id);
    if (id) sp.set('ordem', id);
    return `?${sp.toString()}#produtos`;
  };
  // Mais clicados da semana (cliques de verdade, guardados pelo /r/).
  const popular = [...products]
    .filter((p) => p.clicks7d > 0)
    .sort((a, b) => b.clicks7d - a.clicks7d)
    .slice(0, 5);
  const showPopular = browsing && products.length >= 8 && popular.length >= 4;
  // Fileira de ofertas: só quando a loja tem produtos suficientes para não repetir a grade.
  const deals = products
    .filter((p) => p.id !== featured?.id && discount(p) >= 5 && !(showPopular && popular.some((x) => x.id === p.id)))
    .sort((a, b) => discount(b) - discount(a))
    .slice(0, 5);
  const showDeals = browsing && products.length >= 8 && deals.length >= 4;
  // Quadros de categoria: a foto é o primeiro produto com foto daquela categoria.
  const tiles = browsing
    ? filters
        .filter((f) => f.kind !== 'preco')
        .slice(0, 6)
        .map((filter) => ({ filter, product: products.find((p) => p.image && filter.test(p)) ?? products.find((p) => filter.test(p)) }))
        .filter((t): t is { filter: StoreFilter; product: Product } => Boolean(t.product))
    : [];
  const c = store.color;
  // Sem foto enviada pela pessoa (vazio ou foto da biblioteca), o topo vira uma vitrine com os produtos da loja.
  const withPhoto = products.filter(hasPhoto);
  const showcase = (!store.heroImage || store.heroImage.startsWith('/fundos/')) && withPhoto.length >= 3;
  const showcaseItems = [...withPhoto.filter((p) => p.id === featured?.id), ...withPhoto.filter((p) => p.id !== featured?.id)].slice(0, 3);
  const hero = showcase ? undefined : store.heroImage;
  const heroRemote = Boolean(hero && !hero.startsWith('/'));
  const highlights = (store.highlights ?? []).filter((h) => h.title).slice(0, 3);
  const title = store.headline?.trim() || store.name;
  const nav = (href: string) => (preview ? undefined : href);
  const style = store.heroStyle ?? 'classico';
  const light = style === 'dividido';
  const fonts = fontSet(store.font);
  const hasOwn = products.some(isOwn);

  return (
    <div className={`min-h-screen bg-domu-paper ${fonts.className}`} style={fonts.style}>
      {!preview && !store.demo && <VisitBeacon slug={store.slug} />}
      {store.demo && !preview && (
        <div className="relative z-10 bg-black text-white">
          <div className={`${WRAP} flex min-h-[48px] items-center justify-between gap-3 text-[13px]`}>
            <Link href="/" className="group inline-flex min-h-[44px] items-center gap-2 font-semibold">
              <ArrowLeft className="h-4 w-4 transition-transform duration-200 group-hover:-translate-x-0.5" aria-hidden />
              Voltar para o site
            </Link>
            <p className="hidden text-white/60 sm:block">Esta é uma loja de exemplo, feita com a Domu Sales.</p>
            <Link href="/cadastro" className="inline-flex min-h-[36px] items-center rounded-lg bg-white px-4 font-semibold text-black transition hover:bg-white/90">
              Criar a minha
            </Link>
          </div>
        </div>
      )}

      {/* Faixa de avisos na cor da loja (os destaques escritos na criação), como nas lojas grandes */}
      {highlights.length > 0 && (
        <div className="text-white" style={{ background: c }}>
          <ul className={`${WRAP} flex min-h-[36px] items-center justify-center gap-x-8 text-[12.5px] font-medium`}>
            {highlights.map((h, i) => (
              <li key={h.title} title={h.text || undefined} className={i > 0 ? 'hidden md:block' : 'truncate'}>
                {h.title}
              </li>
            ))}
          </ul>
        </div>
      )}

      <StoreHeader store={store} filters={catFilters} q={q} preview={preview} />

      {showcase ? (
        <ShowcaseHero store={store} title={title} items={showcaseItems} count={products.length} preview={preview} center={style === 'centro'} />
      ) : (
        /* TOPO: três estilos (look.ts). Mais baixo que antes, para os produtos aparecerem logo. */
        <header className={`relative isolate overflow-hidden ${light ? 'bg-white text-domu-navy' : 'bg-domu-navy text-white'}`}>
          {!light &&
            (hero ? (
              <>
                <Image src={hero} alt="" fill priority sizes="100vw" unoptimized={heroRemote} className="-z-20 object-cover" />
                {style === 'centro' ? (
                  <div aria-hidden className="absolute inset-0 -z-10 bg-[radial-gradient(70%_80%_at_50%_50%,rgba(6,8,14,.72),rgba(6,8,14,.5))]" />
                ) : (
                  // Escurece à esquerda (onde fica o texto)
                  <div aria-hidden className="absolute inset-0 -z-10 bg-[linear-gradient(90deg,rgba(6,8,14,.88)_0%,rgba(6,8,14,.66)_42%,rgba(6,8,14,.18)_100%)]" />
                )}
                <div aria-hidden className="absolute inset-0 -z-10" style={{ background: `linear-gradient(0deg, ${c}55, transparent 45%)` }} />
              </>
            ) : (
              <div
                aria-hidden
                className="pointer-events-none absolute inset-0 -z-10"
                style={{
                  background:
                    style === 'centro'
                      ? `radial-gradient(60% 70% at 50% 0%, ${c}cc, transparent 70%), radial-gradient(40% 50% at 50% 110%, ${c}66, transparent 70%)`
                      : `radial-gradient(55% 75% at 88% 0%, ${c}d9, transparent 70%), radial-gradient(45% 60% at 0% 100%, ${c}73, transparent 70%)`,
                }}
              />
            ))}

          <div className={`relative ${WRAP}`}>
            {style === 'centro' ? (
              <div className="mx-auto flex max-w-3xl flex-col items-center justify-center py-12 text-center sm:min-h-[420px] sm:py-16 lg:min-h-[460px]">
                <HeroText store={store} title={title} count={products.length} preview={preview} center />
              </div>
            ) : style === 'dividido' ? (
              <div className="grid items-center gap-10 py-10 lg:grid-cols-[1fr_1.1fr] lg:gap-14 lg:py-14">
                <div className="max-w-xl">
                  <HeroText store={store} title={title} count={products.length} preview={preview} light />
                </div>
                {hero ? (
                  <div className="relative aspect-[4/3] overflow-hidden rounded-xl lg:aspect-[16/11]">
                    <Image src={hero} alt="" fill priority sizes="(max-width: 1024px) 100vw, 55vw" unoptimized={heroRemote} className="object-cover" />
                  </div>
                ) : (
                  <div className="grid aspect-[4/3] grid-cols-2 gap-3 rounded-xl p-3 lg:aspect-[16/11]" style={{ background: `${c}14` }}>
                    {(collage.length ? collage : products).slice(0, 2).map((p, i) => (
                      <ProductThumb key={p.id} product={p} className={`h-full rounded-lg ${i === 1 ? 'mt-10' : 'mb-10'}`} sizes="320px" priority />
                    ))}
                  </div>
                )}
              </div>
            ) : (
              <div className="grid items-center gap-12 py-10 sm:min-h-[420px] sm:py-14 lg:min-h-[460px] lg:grid-cols-[1.15fr_1fr]">
                <div className="max-w-xl">
                  <HeroText store={store} title={title} count={products.length} preview={preview} />
                </div>
                {/* Sem imagem de fundo: colagem de produtos */}
                {!hero && (
                  <div className="relative hidden h-[380px] lg:block">
                    {collage[0] && (
                      <div className="absolute right-0 top-0 w-[54%]">
                        <ProductThumb product={collage[0]} className="aspect-[4/5] rounded-xl shadow-[0_40px_80px_-30px_rgba(0,0,0,.7)]" sizes="320px" priority />
                      </div>
                    )}
                    {collage[1] && (
                      <div className="absolute bottom-0 left-[6%] w-[42%]">
                        <ProductThumb product={collage[1]} className="aspect-square rounded-xl shadow-[0_40px_80px_-30px_rgba(0,0,0,.7)]" sizes="260px" priority />
                      </div>
                    )}
                  </div>
                )}
              </div>
            )}
          </div>
        </header>
      )}

      <main className={`${WRAP} pb-20`}>
        {/* Compre por categoria: um quadro com foto por categoria */}
        {tiles.length >= 3 && (
          <section aria-labelledby="categorias" className="pt-12">
            <h2 id="categorias" className="store-head text-2xl text-domu-navy sm:text-3xl">
              Compre por categoria
            </h2>
            <div
              className={`-mx-4 mt-6 flex snap-x gap-3 overflow-x-auto px-4 pb-2 [scrollbar-width:none] sm:-mx-6 sm:gap-4 sm:px-6 lg:mx-0 lg:grid lg:overflow-visible lg:px-0 lg:pb-0 ${TILE_COLS[tiles.length]}`}
            >
              {tiles.map(({ filter, product }) => (
                <a key={filter.id} href={nav(`?filtro=${filter.id}#produtos`)} className="group w-[38%] shrink-0 snap-start sm:w-[24%] lg:w-auto">
                  <div className="overflow-hidden rounded-xl transition duration-300 group-hover:-translate-y-0.5 group-hover:shadow-lift">
                    <ProductThumb product={product} className="aspect-square rounded-xl" sizes="(max-width: 1024px) 40vw, 16vw" />
                  </div>
                  <p className="mt-2.5 text-sm font-semibold text-domu-navy underline-offset-4 group-hover:underline">{filter.label}</p>
                </a>
              ))}
            </div>
          </section>
        )}

        {/* Destaque da semana */}
        {featured && browsing && !showcase && products.length > 3 && (
          <section className="pt-12">
            <a
              href={preview ? undefined : isOwn(featured) ? productPath(store, featured) : clickHref(featured.id, store.slug, 'destaque')}
              target={isOwn(featured) ? undefined : '_blank'}
              rel={isOwn(featured) ? undefined : 'nofollow sponsored noopener'}
              className="group grid cursor-pointer overflow-hidden rounded-xl bg-white shadow-card transition duration-300 hover:-translate-y-0.5 hover:shadow-lift md:grid-cols-2"
            >
              <ProductThumb product={featured} className="aspect-[4/3] rounded-none md:aspect-auto md:min-h-[360px]" sizes="(max-width: 768px) 100vw, 50vw" />
              <div className="flex flex-col justify-center p-8 sm:p-12">
                <p className="text-xs font-semibold uppercase tracking-[.2em]" style={{ color: c }}>
                  Destaque da semana
                </p>
                <h2 className="store-head mt-3 text-3xl leading-tight text-domu-navy sm:text-4xl">{featured.title}</h2>
                <div className="mt-6 flex flex-wrap items-baseline gap-3">
                  <p className="font-display text-4xl font-extrabold text-domu-navy">{brl(featured.price)}</p>
                  {featured.oldPrice && <p className="text-base text-slate-400 line-through">{brl(featured.oldPrice)}</p>}
                  {discount(featured) > 0 && <span className="rounded-md bg-emerald-50 px-2.5 py-1 text-xs font-bold text-emerald-700">-{discount(featured)}%</span>}
                </div>
                <span className="mt-8 inline-flex w-fit items-center gap-3 rounded-lg bg-domu-navy py-2 pl-6 pr-2 text-[15px] font-semibold text-white transition group-hover:bg-domu-navy-2">
                  {isOwn(featured) ? 'Ver o produto' : `Ver na ${CHANNEL_LABELS[featured.channel]}`}
                  <span
                    className="flex h-9 w-9 items-center justify-center rounded-lg text-white transition-transform duration-300 group-hover:translate-x-0.5"
                    style={{ background: c }}
                  >
                    <ArrowUpRight className="h-4 w-4" aria-hidden />
                  </span>
                </span>
              </div>
            </a>
          </section>
        )}

        {showPopular && <ProductRow id="mais-clicados" title="Mais clicados da semana" items={popular} store={store} preview={preview} />}
        {showDeals && <ProductRow id="ofertas" title="Em oferta" items={deals} store={store} preview={preview} />}

        {/* Todos os produtos */}
        <section id="produtos" className="scroll-mt-36 pt-14 md:scroll-mt-24">
          <div className="flex flex-col gap-4 border-b border-slate-200 pb-5 lg:flex-row lg:items-end lg:justify-between">
            <div>
              <h2 className="store-head text-2xl text-domu-navy sm:text-3xl">{q ? `Resultados para “${q}”` : active?.label || 'Todos os produtos'}</h2>
              <p className="mt-1 text-sm text-slate-500">
                {shown.length} {shown.length === 1 ? 'produto' : 'produtos'}
              </p>
            </div>
            {filters.length > 0 && (
              <nav aria-label="Filtros" className="-mx-4 flex gap-2 overflow-x-auto px-4 [scrollbar-width:none] sm:mx-0 sm:flex-wrap sm:px-0">
                {[null, ...filters].map((k) => {
                  const on = (k?.id ?? '') === (active?.id ?? '') && !q;
                  return (
                    <a
                      key={k?.id ?? 'tudo'}
                      href={nav(k ? `?filtro=${k.id}#produtos` : '?#produtos')}
                      aria-current={on ? 'page' : undefined}
                      className={`flex min-h-[40px] shrink-0 cursor-pointer items-center rounded-lg px-4 text-sm font-medium transition ${
                        on ? 'bg-domu-navy text-white' : 'bg-white text-slate-600 ring-1 ring-slate-200 hover:text-domu-navy hover:ring-slate-300'
                      }`}
                    >
                      {k?.label ?? 'Tudo'}
                    </a>
                  );
                })}
              </nav>
            )}
          </div>
          {shown.length > 1 && (
            <nav aria-label="Ordenar" className="-mx-4 mt-4 flex items-center gap-1 overflow-x-auto px-4 text-sm [scrollbar-width:none] sm:mx-0 sm:px-0">
              <span className="mr-1 shrink-0 text-slate-500">Ordenar:</span>
              {sorts.map((o) => (
                <a
                  key={o.id || 'relevancia'}
                  href={nav(sortHref(o.id))}
                  aria-current={o.id === sort.id ? 'true' : undefined}
                  className={`flex min-h-[36px] shrink-0 items-center rounded-md px-3 font-medium transition ${o.id === sort.id ? 'bg-white text-domu-navy shadow-[0_1px_2px_rgb(15_23_42/0.08)]' : 'text-slate-500 hover:text-domu-navy'}`}
                >
                  {o.label}
                </a>
              ))}
            </nav>
          )}
          {shown.length > 0 ? (
            <div className={`mt-6 ${GRID}`}>
              {shown.map((p) => (
                <ProductCard key={p.id} p={p} store={store} preview={preview} />
              ))}
            </div>
          ) : (
            <div className="mt-10 rounded-xl bg-white p-10 text-center shadow-card">
              <p className="font-display text-xl font-bold text-domu-navy">{products.length ? 'Nenhum produto encontrado.' : 'Os produtos da loja aparecem aqui.'}</p>
              {products.length > 0 && (
                <a href={nav('?#produtos')} className="mt-4 inline-flex min-h-[44px] items-center rounded-lg bg-domu-navy px-5 text-sm font-semibold text-white">
                  Ver todos os produtos
                </a>
              )}
            </div>
          )}
        </section>

        {/* Sobre a loja */}
        {store.about && (
          <section id="sobre" className="mt-20 grid scroll-mt-28 gap-8 rounded-xl bg-white p-8 shadow-card sm:p-12 lg:grid-cols-[1fr_1.4fr] lg:gap-16">
            <div>
              <p className="text-xs font-semibold uppercase tracking-[.2em]" style={{ color: c }}>
                Sobre a loja
              </p>
              <h2 className="store-head mt-3 text-3xl leading-tight text-domu-navy sm:text-4xl">
                <Accent text={store.name} className="text-domu-navy" />
              </h2>
            </div>
            <div>
              <p className="whitespace-pre-line text-lg leading-relaxed text-slate-700">{store.about}</p>
              {store.whatsapp && (
                <a
                  href={preview ? undefined : `https://wa.me/${store.whatsapp}?text=${encodeURIComponent(`Olá! Vi a ${store.name} e queria falar com você.`)}`}
                  target="_blank"
                  rel="noopener"
                  className="mt-6 inline-flex min-h-[48px] cursor-pointer items-center gap-2 rounded-lg bg-[#25D366] px-5 text-sm font-semibold text-white transition hover:bg-[#1EBE5A]"
                >
                  <MessageCircle className="h-4 w-4" aria-hidden /> Falar no WhatsApp
                </a>
              )}
            </div>
          </section>
        )}
      </main>

      <StoreFooter store={store} products={products} preview={preview} hideCredit={showcase} />
      {hasOwn && !preview && (store.whatsapp || store.demo) && <OrderBar slug={store.slug} storeName={store.name} whatsapp={store.whatsapp ?? ''} />}
    </div>
  );
}

/** Rodapé da loja (vitrine e páginas de produto). */
export function StoreFooter({ store, products, preview = false, hideCredit = false }: { store: Store; products: Product[]; preview?: boolean; hideCredit?: boolean }) {
  const c = store.color;
  const base = `/${store.slug}`;
  const nav = (href: string) => (preview ? undefined : href);
  const filters = buildFilters(products);
  const hasOwn = products.some(isOwn);
  const partners = [...new Set(products.filter((p) => !isOwn(p)).map((p) => CHANNEL_LABELS[p.channel]))];
  // Anúncio da própria loja no ML ou na Shopee (ML_LOJA, SHOPEE_LOJA) não é comissão.
  const commission = products.some((p) => !isOwn(p) && p.channel !== 'ML_LOJA' && p.channel !== 'SHOPEE_LOJA');
  const credit = hideCredit ? undefined : backgroundCredit(store.heroImage);
  return (
    <footer className="relative isolate overflow-hidden bg-domu-navy text-white">
      <div aria-hidden className="pointer-events-none absolute inset-x-0 top-0 -z-10 h-px" style={{ background: `linear-gradient(90deg, transparent, ${c}, transparent)` }} />
      <div aria-hidden className="pointer-events-none absolute inset-0 -z-10" style={{ background: `radial-gradient(50% 80% at 0% 0%, ${c}26, transparent 70%)` }} />
      <div className={`${WRAP} pb-8 pt-16`}>
        <div className="grid gap-12 lg:grid-cols-[1.5fr_1fr_1fr]">
          <div className="max-w-sm">
            <p className="store-head text-[1.9rem] leading-tight">
              <Accent text={store.name} className="text-white/90" />
            </p>
            {store.tagline && <p className="mt-4 text-sm leading-relaxed text-white/60">{store.tagline}</p>}
            {store.whatsapp && (
              <a
                href={preview ? undefined : `https://wa.me/${store.whatsapp}?text=${encodeURIComponent(`Olá! Vi a ${store.name} e queria falar com você.`)}`}
                target="_blank"
                rel="noopener"
                className="mt-6 inline-flex min-h-[44px] items-center gap-2 rounded-lg bg-[#25D366] px-4 text-sm font-semibold text-white transition hover:bg-[#1EBE5A]"
              >
                <MessageCircle className="h-4 w-4" aria-hidden /> Falar no WhatsApp
              </a>
            )}
          </div>

          <nav aria-label="Na loja">
            <p className="text-xs font-semibold uppercase tracking-[.18em] text-white/40">Na loja</p>
            <ul className="mt-4 grid gap-1 text-sm">
              <li>
                <a href={nav(`${base}?#produtos`)} className="inline-flex min-h-[36px] items-center text-white/75 transition hover:text-white">
                  Todos os produtos
                </a>
              </li>
              {filters.slice(0, 5).map((k) => (
                <li key={k.id}>
                  <a href={nav(`${base}?filtro=${k.id}#produtos`)} className="inline-flex min-h-[36px] items-center text-white/75 transition hover:text-white">
                    {k.label}
                  </a>
                </li>
              ))}
              {store.about && (
                <li>
                  <a href={nav(`${base}#sobre`)} className="inline-flex min-h-[36px] items-center text-white/75 transition hover:text-white">
                    Sobre a loja
                  </a>
                </li>
              )}
            </ul>
          </nav>

          <div>
            <p className="text-xs font-semibold uppercase tracking-[.18em] text-white/40">Como comprar</p>
            <ul className="mt-4 grid gap-4 text-sm leading-relaxed text-white/65">
              {partners.length > 0 && (
                <li>
                  <span className="font-semibold text-white">Lojas parceiras.</span> Você finaliza a compra direto na loja oficial
                  {partners.length <= 3 ? ` (${partners.join(', ')})` : ''}, com a entrega e a garantia dela.
                </li>
              )}
              {hasOwn && (
                <li>
                  <span className="font-semibold text-white">Pronta entrega.</span> Os produtos da casa são pedidos pelo WhatsApp.
                </li>
              )}
              {!partners.length && !hasOwn && <li>Os produtos da loja aparecem aqui assim que forem adicionados.</li>}
            </ul>
          </div>
        </div>

        <div className="mt-14 flex flex-col gap-4 border-t border-white/10 pt-6 text-xs text-white/45 sm:flex-row sm:items-center sm:justify-between">
          <div className="grid gap-1">
            <p>
              © {new Date().getFullYear()} {store.name}.{commission && ' Posso ganhar uma comissão pelas compras feitas nos links das lojas parceiras.'}
              {products.some((p) => p.channel === 'AMAZON') && ' Como Associado da Amazon, ganho com compras qualificadas.'}
            </p>
            {credit && (
              <p className="text-white/35">
                Foto do topo:{' '}
                <a href={preview ? undefined : credit.page} className="underline-offset-2 hover:underline">
                  {credit.by}
                </a>{' '}
                (Unsplash, CC0)
              </p>
            )}
          </div>
          {preview ? (
            <span className="inline-flex shrink-0 items-center gap-1.5 text-white/55 transition hover:text-white">
              Loja criada com <span className="font-display font-bold text-white">Domu</span>
              <span className="-ml-1 font-display font-bold text-sky-300">Sales</span>
            </span>
          ) : (
            <Link href="/" target="_blank" rel="noopener noreferrer" className="inline-flex shrink-0 items-center gap-1.5 text-white/55 transition hover:text-white">
              Loja criada com <span className="font-display font-bold text-white">Domu</span>
              <span className="-ml-1 font-display font-bold text-sky-300">Sales</span>
            </Link>
          )}
        </div>
      </div>
    </footer>
  );
}
