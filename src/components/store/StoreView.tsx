import Image from 'next/image';
import Link from 'next/link';
import { ArrowLeft, ArrowRight, ArrowUpRight, ChevronDown, Menu, MessageCircle, Search, ShieldCheck, SlidersHorizontal, Sparkles, Tag, Truck } from 'lucide-react';
import { CHANNEL_LABELS } from '@/lib/channels';
import { fontSet } from './fonts';
import { buildFilters, type StoreFilter } from '@/lib/store/filters';
import { productPath } from '@/lib/seo';
import { ChannelIcon, ProductThumb } from '@/components/brand';
import { brl, isOwn, type Channel, type Product, type Store } from '@/lib/demo';
import { clickHref } from '@/lib/track';
import VisitBeacon from './VisitBeacon';
import Carousel from './Carousel';
import StickyBar from './StickyBar';
import { AddToOrder, OrderBar } from './OrderCart';
import { backgroundCredit } from '@/lib/store/themes';

/**
 * A vitrine da loja. Usada na página pública (/<loja>) e na prévia da criação de loja
 * (preview: sem links de verdade, nada sai da tela).
 *
 * Estrutura (referência: modelos de e-commerce enviados pelo Alan no Figma, dez/2026; só a estrutura,
 * as cores são as da loja): faixa de avisos, topo com busca, nome no centro e categorias embaixo,
 * banner, faixa de vantagens, categorias em círculos, fileiras de produtos que deslizam, banners de
 * destaque, bloco "sobre" com produtos ao lado, lista completa com filtros na lateral e rodapé em colunas.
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

/** Conversa com a loja no WhatsApp. */
export const chatLink = (store: Store) => `https://wa.me/${store.whatsapp ?? ''}?text=${encodeURIComponent(`Olá! Vi a ${store.name} e queria falar com você.`)}`;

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

/** Para onde o produto leva: parceira vai direto para a oferta (é o clique que dá comissão); próprio abre a página dele. */
const productHref = (store: Store, p: Product, origin: 'vitrine' | 'destaque', preview?: boolean) =>
  preview ? undefined : isOwn(p) ? productPath(store, p) : clickHref(p.id, store.slug, origin);
const external = (p: Product) => (isOwn(p) ? {} : { target: '_blank', rel: 'nofollow sponsored noopener' });

/**
 * Cartão de produto: foto com o desconto no canto, de onde é, nome, preço e o botão "Comprar" embaixo.
 * Produto próprio troca o botão por "Adicionar ao pedido" (WhatsApp).
 */
export function ProductCard({ p, store, preview }: { p: Product; store: Store; preview?: boolean }) {
  const off = discount(p);
  const own = isOwn(p);
  const href = productHref(store, p, 'vitrine', preview);
  return (
    <div className="group flex h-full min-w-0 flex-col">
      <a
        href={href}
        {...external(p)}
        className="flex flex-1 cursor-pointer flex-col overflow-hidden rounded-xl bg-white ring-1 ring-slate-200/80 transition duration-300 hover:-translate-y-0.5 hover:shadow-lift focus-visible:outline-offset-2"
      >
        <div className="relative overflow-hidden">
          <ProductThumb product={p} className="aspect-square rounded-none" sizes="(max-width: 640px) 78vw, (max-width: 1024px) 44vw, 25vw" />
          {off > 0 && <span className="absolute left-2.5 top-2.5 rounded-md bg-domu-navy px-2 py-1 text-[11px] font-bold text-white">-{off}%</span>}
          {own && (
            <span className="absolute right-2.5 top-2.5 inline-flex items-center gap-1 rounded-md bg-white px-2 py-1 text-[10px] font-semibold text-emerald-700">
              <span className="h-1.5 w-1.5 rounded-sm bg-emerald-500" /> Pronta entrega
            </span>
          )}
        </div>
        <div className="flex flex-1 flex-col border-t border-slate-100 bg-slate-50/60 p-3 sm:p-4">
          <p className="text-[11px] font-medium uppercase tracking-wide text-slate-400">{own ? store.name : CHANNEL_LABELS[p.channel]}</p>
          <p className="mt-1 line-clamp-2 min-h-[2.6em] text-[14px] leading-snug text-slate-800">{p.title}</p>
          <div className="mt-auto flex flex-wrap items-baseline gap-x-2 border-t border-slate-200/70 pt-3">
            <p className="font-display text-[17px] font-extrabold leading-tight text-domu-navy sm:text-lg">{brl(p.price)}</p>
            {p.oldPrice && <p className="text-xs text-slate-400 line-through">{brl(p.oldPrice)}</p>}
          </div>
        </div>
      </a>
      {own && !preview && (store.whatsapp || store.demo) ? (
        <AddToOrder slug={store.slug} product={{ id: p.id, title: p.title, price: p.price }} />
      ) : own ? (
        <a
          href={preview ? undefined : orderLink(store, p)}
          target="_blank"
          rel="noopener"
          className="mt-3 flex min-h-[44px] cursor-pointer items-center justify-center gap-1.5 rounded-lg bg-[#25D366] text-[13px] font-semibold text-white transition duration-200 hover:bg-[#1EBE5A] active:scale-[.98]"
        >
          <MessageCircle className="h-4 w-4" aria-hidden /> {preview ? 'Adicionar ao pedido' : 'Pedir no WhatsApp'}
        </a>
      ) : (
        <a
          href={href}
          {...external(p)}
          tabIndex={-1}
          className="mt-3 flex min-h-[44px] cursor-pointer items-center justify-center gap-1.5 rounded-lg text-[13px] font-semibold uppercase tracking-wide ring-1 ring-inset transition duration-200 hover:text-white active:scale-[.98] [&:hover]:bg-[var(--c)]"
          style={{ color: store.color, ['--tw-ring-color' as string]: store.color, ['--c' as string]: store.color }}
        >
          Comprar <ArrowUpRight className="h-3.5 w-3.5" aria-hidden />
        </a>
      )}
    </div>
  );
}

/** Título de seção centralizado, como nos modelos. */
function SectionTitle({ id, children }: { id: string; children: React.ReactNode }) {
  return (
    <h2 id={id} className="store-head text-center text-2xl uppercase tracking-[.04em] text-domu-navy sm:text-[1.7rem]">
      {children}
    </h2>
  );
}

/** Fileira de produtos que desliza (mais vendidos, ofertas, parecidos). */
export function ProductRow({ id, title, items, store, preview }: { id: string; title: string; items: Product[]; store: Store; preview: boolean }) {
  return (
    <section aria-labelledby={id} className="pt-16">
      <SectionTitle id={id}>{title}</SectionTitle>
      <div className="mt-8">
        <Carousel label={title}>
          {items.map((p) => (
            <ProductCard key={p.id} p={p} store={store} preview={preview} />
          ))}
        </Carousel>
      </div>
    </section>
  );
}

/**
 * Topo fixo da loja: busca à esquerda, nome da loja no centro, WhatsApp à direita e,
 * embaixo, a faixa de categorias. No celular, as categorias ficam no menu e a busca numa linha só dela.
 */
export function StoreHeader({ store, filters, q = '', preview = false, deals = false }: { store: Store; filters: StoreFilter[]; q?: string; preview?: boolean; deals?: boolean }) {
  const base = `/${store.slug}`;
  const nav = (href: string) => (preview ? undefined : href);
  const search = (id: string, extra: string) => (
    <form
      action={nav(`${base}#produtos`)}
      method="get"
      role="search"
      className={`flex h-10 items-center gap-2 rounded-lg bg-white/60 px-3 text-slate-700 ring-1 ring-slate-900/10 transition focus-within:bg-white focus-within:ring-2 group-data-[scrolled=true]/bar:bg-white/80 ${extra}`}
    >
      <label htmlFor={id} className="sr-only">
        Buscar produto
      </label>
      <input id={id} name="q" defaultValue={q} placeholder="O que você procura?" readOnly={preview} className="h-full w-full min-w-0 bg-transparent text-sm outline-none" />
      <Search className="h-4 w-4 shrink-0 text-slate-400" aria-hidden />
    </form>
  );
  const links = [
    { id: '', label: 'Todos os produtos', href: `${base}?#produtos` },
    ...filters.slice(0, 7).map((k) => ({ id: k.id, label: k.label, href: `${base}?filtro=${k.id}#produtos` })),
  ];
  return (
    <StickyBar>
      <div className={`${WRAP} grid h-16 grid-cols-[1fr_auto_1fr] items-center gap-3 sm:h-[72px]`}>
        <div className="flex min-w-0 items-center">
          {/* Celular: menu com as categorias (sem JavaScript) */}
          <details className="group relative md:hidden">
            <summary className="flex h-10 w-10 cursor-pointer list-none items-center justify-center rounded-lg text-domu-navy hover:bg-slate-900/5 [&::-webkit-details-marker]:hidden">
              <Menu className="h-5 w-5" aria-hidden />
              <span className="sr-only">Abrir o menu</span>
            </summary>
            <nav aria-label="Menu" className="absolute left-0 top-12 z-40 grid w-64 gap-0.5 rounded-xl bg-white p-2 shadow-lift ring-1 ring-slate-200">
              {links.map((l) => (
                <a key={l.id || 'tudo'} href={nav(l.href)} className="flex min-h-[44px] items-center rounded-lg px-3 text-sm font-medium text-slate-700 hover:bg-slate-50">
                  {l.label}
                </a>
              ))}
              {store.about && (
                <a href={nav(`${base}#sobre`)} className="flex min-h-[44px] items-center rounded-lg px-3 text-sm font-medium text-slate-700 hover:bg-slate-50">
                  Sobre a loja
                </a>
              )}
            </nav>
          </details>
          {search('busca', 'hidden w-full max-w-xs md:flex')}
        </div>

        {/* O nome da loja é a marca: no centro, na fonte dos títulos, e volta para o início. */}
        <a href={nav(base)} aria-label={`${store.name}: início`} className="flex min-h-[44px] min-w-0 items-center justify-center text-center">
          <span className="store-head truncate text-[1.4rem] leading-none text-domu-navy sm:text-[1.8rem] lg:max-w-[26rem]">
            <Accent text={store.name} className="text-domu-navy" />
          </span>
        </a>

        <div className="flex items-center justify-end gap-2">
          {store.whatsapp && (
            <a
              href={preview ? undefined : chatLink(store)}
              target="_blank"
              rel="noopener"
              aria-label="Falar no WhatsApp"
              className="flex h-10 items-center gap-1.5 rounded-lg px-2.5 text-sm font-semibold text-domu-navy transition hover:bg-slate-900/5 sm:px-3"
            >
              <MessageCircle className="h-5 w-5 text-[#25D366]" aria-hidden /> <span className="hidden lg:inline">Fale com a loja</span>
            </a>
          )}
        </div>
      </div>

      {(filters.length > 0 || deals) && (
        <nav aria-label="Categorias" className="hidden border-t border-slate-900/[.06] md:block">
          <div className={`${WRAP} flex min-h-[44px] items-center justify-center gap-x-1 overflow-x-auto [scrollbar-width:none]`}>
            {links.map((l) => (
              <a
                key={l.id || 'tudo'}
                href={nav(l.href)}
                className="flex min-h-[40px] shrink-0 items-center rounded-md px-3.5 text-[13px] font-medium uppercase tracking-wide text-slate-600 transition hover:text-domu-navy"
              >
                {l.label}
              </a>
            ))}
            {deals && (
              <a
                href={nav(`${base}?ordem=maior-desconto#produtos`)}
                className="ml-2 flex min-h-[30px] shrink-0 items-center rounded-md px-3 text-[12px] font-bold uppercase tracking-wide text-white transition hover:brightness-110"
                style={{ background: store.color }}
              >
                Ofertas
              </a>
            )}
          </div>
        </nav>
      )}
      {/* No celular a busca fica numa linha só dela, como nos apps de compra. */}
      <div className={`${WRAP} pb-3 md:hidden`}>{search('busca-celular', 'flex w-full')}</div>
    </StickyBar>
  );
}

/** Texto do banner (frase, apresentação e botão), igual nos três estilos. */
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
        style={{ fontSize: `calc(clamp(2.2rem, 4.6vw, ${center ? '4.2rem' : '3.8rem'}) * var(--store-head-scale, 1))` }}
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
  { id: 'maior-preco', label: 'Maior preço', apply: (l) => [...l].sort((a, b) => b.price - a.price) },
  { id: 'maior-desconto', label: 'Maior desconto', apply: (l) => [...l].sort((a, b) => discount(b) - discount(a)) },
  { id: 'mais-clicados', label: 'Mais clicados', apply: (l) => [...l].sort((a, b) => b.clicks7d - a.clicks7d) },
];

/** Produtos por página na lista completa. */
const PAGE_SIZE = 24;

/** Produto com foto de verdade (não a imagem de "sem foto"). */
const hasPhoto = (p: Product) => Boolean(p.image) && p.image !== '/produto-sem-foto.svg';

/**
 * Banner quando a pessoa não enviou foto: fundo claro na cor da loja e os produtos dela em destaque
 * (um grande e dois menores, com o preço), em vez de uma foto genérica.
 */
function ShowcaseHero({ store, title, items, count, preview, center }: { store: Store; title: string; items: Product[]; count: number; preview: boolean; center: boolean }) {
  const c = store.color;
  return (
    <header className="relative isolate overflow-hidden rounded-xl bg-white text-domu-navy">
      <div aria-hidden className="absolute inset-0 -z-10" style={{ background: `linear-gradient(180deg, ${c}1a, ${c}08)` }} />
      <div className="grid items-center gap-10 px-6 py-10 sm:px-10 lg:grid-cols-[1fr_1.05fr] lg:gap-14 lg:px-14 lg:py-12">
        <div className={`max-w-xl ${center ? 'lg:mx-auto lg:text-center' : ''}`}>
          <HeroText store={store} title={title} count={count} preview={preview} light center={center} />
        </div>
        <div className="grid grid-cols-3 gap-3 lg:h-[420px] lg:grid-cols-2 lg:grid-rows-2 lg:gap-4">
          {items.map((p, i) => (
            <a
              key={p.id}
              href={productHref(store, p, 'destaque', preview)}
              {...external(p)}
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

/** Faixa de vantagens logo abaixo do banner: como funciona a compra nesta loja (fatos, não promessas). */
export function Benefits({ store, products }: { store: Store; products: Product[] }) {
  const partners = [...new Set(products.filter((p) => !isOwn(p) && p.channel !== 'ML_LOJA' && p.channel !== 'SHOPEE_LOJA').map((p) => CHANNEL_LABELS[p.channel]))];
  const own = products.some(isOwn);
  const deals = products.filter((p) => discount(p) >= 5).length;
  const items: { Icon: typeof Truck; title: string; text: string }[] = [];
  if (partners.length)
    items.push({ Icon: ShieldCheck, title: 'Compra segura', text: partners.length <= 2 ? `Você paga direto na ${partners.join(' ou na ')}` : 'Você paga direto na loja oficial' });
  if (partners.length) items.push({ Icon: Truck, title: 'Entrega e garantia', text: 'Pela loja onde você comprar' });
  if (own) items.push({ Icon: Sparkles, title: 'Pronta entrega', text: 'Produtos da casa, prontos para sair' });
  if (store.whatsapp) items.push({ Icon: MessageCircle, title: 'Atendimento no WhatsApp', text: 'Tire dúvidas antes de comprar' });
  if (deals >= 2) items.push({ Icon: Tag, title: `${deals} ofertas`, text: 'Com preço abaixo do normal' });
  const shown = items.slice(0, 4);
  if (shown.length < 2) return null;
  return (
    <section aria-label="Como comprar" className="mt-6 bg-slate-50 py-5 sm:py-6">
      <ul
        className={`${WRAP} flex snap-x gap-6 overflow-x-auto [scrollbar-width:none] md:grid md:overflow-visible ${shown.length === 4 ? 'md:grid-cols-4' : shown.length === 3 ? 'md:grid-cols-3' : 'md:grid-cols-2'}`}
      >
        {shown.map(({ Icon, title, text }) => (
          <li key={title} className="flex w-[80%] shrink-0 snap-start items-center gap-3 md:w-auto md:justify-center">
            <Icon className="h-6 w-6 shrink-0" style={{ color: store.color }} aria-hidden />
            <div className="min-w-0">
              <p className="text-[13px] font-bold uppercase tracking-wide text-domu-navy">{title}</p>
              <p className="text-[13px] text-slate-500">{text}</p>
            </div>
          </li>
        ))}
      </ul>
    </section>
  );
}

export default function StoreView({
  store,
  products,
  q = '',
  filtro = '',
  ordem = '',
  pagina = 1,
  preview = false,
}: {
  store: Store;
  products: Product[];
  q?: string;
  /** Filtro ativo (id de lib/store/filters.ts). */
  filtro?: string;
  /** Ordem da lista (id de SORTS). */
  ordem?: string;
  /** Página da lista completa (24 por página). */
  pagina?: number;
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
  const pages = Math.max(1, Math.ceil(shown.length / PAGE_SIZE));
  const page = Math.min(Math.max(1, Math.trunc(pagina) || 1), pages);
  const pageItems = shown.slice((page - 1) * PAGE_SIZE, page * PAGE_SIZE);
  const browsing = !q && !active && !ordem && page === 1;
  // Link da lista mantendo busca, filtro e ordem.
  const listHref = (change: { filtro?: string | null; ordem?: string | null; pagina?: number }) => {
    const sp = new URLSearchParams();
    const f = change.filtro === undefined ? active?.id : change.filtro;
    const o = change.ordem === undefined ? (sort.id ?? '') : change.ordem;
    if (q) sp.set('q', q);
    if (f) sp.set('filtro', f);
    if (o) sp.set('ordem', o);
    if (change.pagina && change.pagina > 1) sp.set('pagina', String(change.pagina));
    return `?${sp.toString()}#produtos`;
  };

  // Mais clicados da semana (cliques de verdade, guardados pelo /r/). Sem cliques ainda: os primeiros da loja.
  const popular = [...products]
    .filter((p) => p.clicks7d > 0)
    .sort((a, b) => b.clicks7d - a.clicks7d)
    .slice(0, 8);
  const topRow = popular.length >= 4 ? { title: 'Os mais clicados', items: popular } : { title: 'Destaques da loja', items: products.slice(0, 8) };
  const showTop = browsing && products.length >= 8;
  // Fileira de ofertas: só quando há ofertas suficientes para não repetir a de cima.
  const deals = products
    .filter((p) => discount(p) >= 5 && !(showTop && topRow.items.slice(0, 4).some((x) => x.id === p.id)))
    .sort((a, b) => discount(b) - discount(a))
    .slice(0, 8);
  const showDeals = browsing && products.length >= 8 && deals.length >= 4;
  // Categorias com foto: a foto é o primeiro produto com foto daquela categoria.
  const tiles = catFilters
    .slice(0, 8)
    .map((filter) => ({ filter, product: products.find((p) => hasPhoto(p) && filter.test(p)) ?? products.find((p) => filter.test(p)) }))
    .filter((t): t is { filter: StoreFilter; product: Product } => Boolean(t.product));
  const showTiles = browsing && tiles.length >= 3;
  // Banners: o produto em destaque grande e duas categorias embaixo (ou duas ofertas, se não houver categorias).
  const halfBanners = (
    tiles.length >= 2 ? tiles.slice(0, 2).map((t) => ({ kind: 'cat' as const, ...t })) : collage.slice(0, 2).map((p) => ({ kind: 'prod' as const, product: p }))
  ).filter((b) => b.product.id !== featured?.id || b.kind === 'cat');
  const showBanners = browsing && products.length >= 6 && featured;
  // Bloco "sobre" com dois produtos ao lado.
  const aside = products.filter((p) => !topRow.items.slice(0, 4).some((x) => x.id === p.id)).slice(0, 6);

  const c = store.color;
  // Sem foto enviada pela pessoa (vazio ou foto da biblioteca), o banner vira uma vitrine com os produtos da loja.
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
  const hasDeals = products.filter((p) => discount(p) >= 5).length >= 2;

  return (
    <div className={`min-h-screen bg-white ${fonts.className}`} style={fonts.style}>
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

      {/* Faixa de avisos na cor da loja (os destaques escritos na criação) */}
      {highlights.length > 0 && (
        <div className="text-white" style={{ background: c }}>
          <ul className={`${WRAP} flex min-h-[34px] items-center justify-center gap-x-8 text-[12.5px] font-medium`}>
            {highlights.map((h, i) => (
              <li key={h.title} title={h.text || undefined} className={i > 0 ? 'hidden md:block' : 'truncate'}>
                {h.title}
              </li>
            ))}
          </ul>
        </div>
      )}

      <StoreHeader store={store} filters={catFilters} q={q} preview={preview} deals={hasDeals} />

      {/* BANNER: dentro da largura da loja, com cantos discretos */}
      <div className={`${WRAP} pt-4 sm:pt-6`}>
        {showcase ? (
          <ShowcaseHero store={store} title={title} items={showcaseItems} count={products.length} preview={preview} center={style === 'centro'} />
        ) : (
          <header className={`relative isolate overflow-hidden rounded-xl ${light ? 'bg-slate-50 text-domu-navy' : 'bg-domu-navy text-white'}`}>
            {!light &&
              (hero ? (
                <>
                  <Image src={hero} alt="" fill priority sizes="100vw" unoptimized={heroRemote} className="-z-20 object-cover" />
                  {style === 'centro' ? (
                    <div aria-hidden className="absolute inset-0 -z-10 bg-[radial-gradient(70%_80%_at_50%_50%,rgba(6,8,14,.72),rgba(6,8,14,.5))]" />
                  ) : (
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

            <div className="relative px-6 sm:px-10 lg:px-14">
              {style === 'centro' ? (
                <div className="mx-auto flex max-w-3xl flex-col items-center justify-center py-12 text-center sm:min-h-[380px] sm:py-16 lg:min-h-[420px]">
                  <HeroText store={store} title={title} count={products.length} preview={preview} center />
                </div>
              ) : style === 'dividido' ? (
                <div className="grid items-center gap-10 py-10 lg:grid-cols-[1fr_1.1fr] lg:gap-14 lg:py-12">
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
                <div className="grid items-center gap-12 py-10 sm:min-h-[380px] sm:py-14 lg:min-h-[420px] lg:grid-cols-[1.15fr_1fr]">
                  <div className="max-w-xl">
                    <HeroText store={store} title={title} count={products.length} preview={preview} />
                  </div>
                  {!hero && (
                    <div className="relative hidden h-[340px] lg:block">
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
      </div>

      <Benefits store={store} products={products} />

      <main className={`${WRAP} pb-20`}>
        {/* Navegue pelas categorias: círculos com a foto de um produto de cada uma */}
        {showTiles && (
          <section aria-labelledby="categorias" className="pt-14">
            <SectionTitle id="categorias">Navegue pelas categorias</SectionTitle>
            <div className="-mx-4 mt-8 flex snap-x gap-5 overflow-x-auto px-4 pb-1 [scrollbar-width:none] sm:-mx-6 sm:px-6 md:mx-0 md:flex-wrap md:justify-center md:gap-8 md:px-0">
              {tiles.map(({ filter, product }) => (
                <a key={filter.id} href={nav(`?filtro=${filter.id}#produtos`)} className="group flex w-[104px] shrink-0 snap-start flex-col items-center text-center sm:w-[124px]">
                  <span
                    className="block w-full overflow-hidden rounded-full ring-2 ring-transparent ring-offset-2 transition duration-300 group-hover:ring-[var(--c)]"
                    style={{ ['--c' as string]: c }}
                  >
                    <ProductThumb product={product} className="aspect-square rounded-full" sizes="124px" />
                  </span>
                  <span className="mt-3 line-clamp-2 text-[13px] font-medium uppercase tracking-wide text-slate-700 group-hover:text-domu-navy">{filter.label}</span>
                </a>
              ))}
            </div>
          </section>
        )}

        {showTop && <ProductRow id="mais-clicados" title={topRow.title} items={topRow.items} store={store} preview={preview} />}

        {/* Banners: o produto em destaque largo e dois menores embaixo */}
        {showBanners && featured && (
          <section aria-label="Destaques" className="grid gap-4 pt-16">
            <a
              href={productHref(store, featured, 'destaque', preview)}
              {...external(featured)}
              className="group grid cursor-pointer overflow-hidden rounded-xl transition duration-300 hover:shadow-lift md:grid-cols-[1fr_1.1fr]"
              style={{ background: `${c}12` }}
            >
              <div className="order-2 flex flex-col justify-center p-7 sm:p-10 md:order-1 lg:p-14">
                <p className="text-xs font-bold uppercase tracking-[.2em]" style={{ color: c }}>
                  {discount(featured) > 0 ? `Destaque · ${discount(featured)}% off` : 'Destaque da semana'}
                </p>
                <h2 className="store-head mt-3 line-clamp-3 text-[1.7rem] leading-tight text-domu-navy sm:text-4xl">{featured.title}</h2>
                <div className="mt-5 flex flex-wrap items-baseline gap-3">
                  <p className="font-display text-3xl font-extrabold text-domu-navy sm:text-4xl">{brl(featured.price)}</p>
                  {featured.oldPrice && <p className="text-base text-slate-400 line-through">{brl(featured.oldPrice)}</p>}
                </div>
                <span
                  className="mt-7 inline-flex w-fit items-center gap-2 rounded-lg px-6 py-3 text-[15px] font-semibold text-white transition group-hover:brightness-110"
                  style={{ background: c }}
                >
                  {isOwn(featured) ? 'Ver o produto' : `Ver na ${CHANNEL_LABELS[featured.channel]}`} <ArrowUpRight className="h-4 w-4" aria-hidden />
                </span>
              </div>
              <div className="order-1 bg-white md:order-2">
                <ProductThumb product={featured} className="aspect-[4/3] h-full rounded-none md:aspect-auto md:min-h-[340px]" sizes="(max-width: 768px) 100vw, 55vw" />
              </div>
            </a>
            {halfBanners.length === 2 && (
              <div className="grid gap-4 md:grid-cols-2">
                {halfBanners.map((b) => {
                  const href = b.kind === 'cat' ? nav(`?filtro=${b.filter.id}#produtos`) : productHref(store, b.product, 'destaque', preview);
                  return (
                    <a
                      key={b.kind === 'cat' ? b.filter.id : b.product.id}
                      href={href}
                      {...(b.kind === 'prod' ? external(b.product) : {})}
                      className="group grid grid-cols-[1fr_1fr] items-center overflow-hidden rounded-xl bg-slate-50 transition duration-300 hover:shadow-lift"
                    >
                      <div className="p-6 sm:p-8">
                        <p className="text-xs font-bold uppercase tracking-[.18em] text-slate-500">{b.kind === 'cat' ? 'Categoria' : 'Oferta'}</p>
                        <p className="store-head mt-2 line-clamp-2 text-2xl leading-tight text-domu-navy">{b.kind === 'cat' ? b.filter.label : b.product.title}</p>
                        <span className="mt-4 inline-flex items-center gap-1.5 text-sm font-semibold underline-offset-4 group-hover:underline" style={{ color: c }}>
                          {b.kind === 'cat' ? 'Ver produtos' : brl(b.product.price)} <ArrowRight className="h-4 w-4" aria-hidden />
                        </span>
                      </div>
                      <ProductThumb product={b.product} className="aspect-square h-full rounded-none" sizes="(max-width: 768px) 50vw, 25vw" />
                    </a>
                  );
                })}
              </div>
            )}
          </section>
        )}

        {showDeals && <ProductRow id="ofertas" title="Em oferta" items={deals} store={store} preview={preview} />}

        {/* Sobre a loja, com produtos ao lado */}
        {store.about && browsing && (
          <section id="sobre" aria-labelledby="sobre-titulo" className="mt-16 scroll-mt-32 rounded-xl bg-slate-50 p-4 sm:p-6 lg:p-8">
            <div className={`grid gap-6 ${aside.length >= 2 ? 'lg:grid-cols-[1fr_1.15fr]' : ''}`}>
              <div className="flex flex-col justify-center rounded-xl p-7 text-white sm:p-10" style={{ background: c }}>
                <p className="text-xs font-bold uppercase tracking-[.2em] text-white/70">Sobre a loja</p>
                <h2 id="sobre-titulo" className="store-head mt-3 text-3xl leading-tight sm:text-4xl">
                  <Accent text={store.name} className="text-white" />
                </h2>
                <p className="mt-5 whitespace-pre-line text-[17px] leading-relaxed text-white/90">{store.about}</p>
                {store.whatsapp && (
                  <a
                    href={preview ? undefined : chatLink(store)}
                    target="_blank"
                    rel="noopener"
                    className="mt-7 inline-flex min-h-[48px] w-fit cursor-pointer items-center gap-2 rounded-lg bg-white px-5 text-sm font-semibold text-domu-navy transition hover:bg-white/90"
                  >
                    <MessageCircle className="h-4 w-4 text-[#25D366]" aria-hidden /> Falar no WhatsApp
                  </a>
                )}
              </div>
              {aside.length >= 2 && (
                <div className="min-w-0">
                  <Carousel label="Escolhidos pela loja" perView="w-[78%] sm:w-[calc((100%-1rem)/2)]">
                    {aside.map((p) => (
                      <ProductCard key={p.id} p={p} store={store} preview={preview} />
                    ))}
                  </Carousel>
                </div>
              )}
            </div>
          </section>
        )}

        {/* Todos os produtos: filtros na lateral (tela grande) ou numa faixa (celular) */}
        <section id="produtos" className="scroll-mt-40 pt-16 md:scroll-mt-32">
          <div className="border-b border-slate-200 pb-5">
            <h2 className="store-head text-2xl uppercase tracking-[.04em] text-domu-navy sm:text-[1.9rem]">
              {q ? `Resultados para “${q}”` : active?.label || 'Todos os produtos'}
            </h2>
            <p className="mt-1 text-sm text-slate-500">
              {shown.length} {shown.length === 1 ? 'produto' : 'produtos'}
              {pages > 1 && ` · página ${page} de ${pages}`}
            </p>
            {/* Aviso perto dos produtos, não só no rodapé (CONAR, mai/2026: link de afiliado é publicidade). */}
            {products.some(paysCommission) && (
              <p className="mt-2 text-xs text-slate-500">Os links das lojas parceiras são de afiliado: a loja pode ganhar uma comissão pela compra, sem custo a mais para você.</p>
            )}
          </div>

          {/* Celular: filtrar e ordenar em duas listas que abrem */}
          {(filters.length > 0 || shown.length > 1) && (
            <div className="mt-4 grid grid-cols-2 gap-2 lg:hidden">
              {filters.length > 0 && (
                <details className="group relative">
                  <summary className="flex min-h-[44px] cursor-pointer list-none items-center justify-center gap-2 rounded-lg bg-slate-50 text-[13px] font-semibold uppercase tracking-wide text-domu-navy ring-1 ring-slate-200 [&::-webkit-details-marker]:hidden">
                    <SlidersHorizontal className="h-4 w-4" aria-hidden /> Filtrar
                  </summary>
                  <div className="absolute left-0 top-12 z-20 grid w-64 gap-0.5 rounded-xl bg-white p-2 shadow-lift ring-1 ring-slate-200">
                    {[null, ...filters].map((k) => (
                      <a
                        key={k?.id ?? 'tudo'}
                        href={nav(listHref({ filtro: k?.id ?? null, pagina: 1 }))}
                        className={`flex min-h-[44px] items-center rounded-lg px-3 text-sm ${(k?.id ?? '') === (active?.id ?? '') ? 'bg-slate-100 font-semibold text-domu-navy' : 'text-slate-700'}`}
                      >
                        {k?.label ?? 'Todos os produtos'}
                      </a>
                    ))}
                  </div>
                </details>
              )}
              {shown.length > 1 && (
                <details className={`group relative ${filters.length ? '' : 'col-span-2'}`}>
                  <summary className="flex min-h-[44px] cursor-pointer list-none items-center justify-center gap-2 rounded-lg bg-slate-50 text-[13px] font-semibold uppercase tracking-wide text-domu-navy ring-1 ring-slate-200 [&::-webkit-details-marker]:hidden">
                    Ordenar <ChevronDown className="h-4 w-4 transition group-open:rotate-180" aria-hidden />
                  </summary>
                  <div className="absolute right-0 top-12 z-20 grid w-56 gap-0.5 rounded-xl bg-white p-2 shadow-lift ring-1 ring-slate-200">
                    {sorts.map((o) => (
                      <a
                        key={o.id || 'relevancia'}
                        href={nav(listHref({ ordem: o.id || null, pagina: 1 }))}
                        className={`flex min-h-[44px] items-center rounded-lg px-3 text-sm ${o.id === sort.id ? 'bg-slate-100 font-semibold text-domu-navy' : 'text-slate-700'}`}
                      >
                        {o.label}
                      </a>
                    ))}
                  </div>
                </details>
              )}
            </div>
          )}

          <div className={`mt-6 grid gap-8 ${filters.length > 0 || shown.length > 1 ? 'lg:grid-cols-[230px_1fr]' : ''}`}>
            {(filters.length > 0 || shown.length > 1) && (
              <aside aria-label="Filtros" className="hidden lg:block">
                <div className="sticky top-36 grid gap-3">
                  {filters.length > 0 && (
                    <div className="rounded-xl ring-1 ring-slate-200">
                      <p className="border-b border-slate-200 px-4 py-3 text-[13px] font-bold uppercase tracking-wide text-domu-navy">
                        {filters.some((f) => f.kind === 'categoria') ? 'Categoria' : 'Filtrar'}
                      </p>
                      <ul className="grid gap-0.5 p-2">
                        {[null, ...filters].map((k) => {
                          const on = (k?.id ?? '') === (active?.id ?? '');
                          return (
                            <li key={k?.id ?? 'tudo'}>
                              <a
                                href={nav(listHref({ filtro: k?.id ?? null, pagina: 1 }))}
                                aria-current={on ? 'page' : undefined}
                                className={`flex min-h-[38px] items-center gap-2.5 rounded-lg px-2 text-sm transition ${on ? 'font-semibold text-domu-navy' : 'text-slate-600 hover:bg-slate-50 hover:text-domu-navy'}`}
                              >
                                <span
                                  className={`flex h-4 w-4 shrink-0 items-center justify-center rounded-[4px] ring-1 ${on ? 'ring-transparent' : 'ring-slate-300'}`}
                                  style={on ? { background: c } : undefined}
                                  aria-hidden
                                >
                                  {on && <span className="h-1.5 w-1.5 rounded-[2px] bg-white" />}
                                </span>
                                {k?.label ?? 'Todos'}
                              </a>
                            </li>
                          );
                        })}
                      </ul>
                    </div>
                  )}
                  {shown.length > 1 && (
                    <div className="rounded-xl ring-1 ring-slate-200">
                      <p className="border-b border-slate-200 px-4 py-3 text-[13px] font-bold uppercase tracking-wide text-domu-navy">Ordenar</p>
                      <ul className="grid gap-0.5 p-2">
                        {sorts.map((o) => (
                          <li key={o.id || 'relevancia'}>
                            <a
                              href={nav(listHref({ ordem: o.id || null, pagina: 1 }))}
                              aria-current={o.id === sort.id ? 'true' : undefined}
                              className={`flex min-h-[38px] items-center rounded-lg px-2 text-sm transition ${o.id === sort.id ? 'font-semibold text-domu-navy' : 'text-slate-600 hover:bg-slate-50 hover:text-domu-navy'}`}
                            >
                              {o.id === sort.id && <span className="mr-2 h-4 w-1 rounded-sm" style={{ background: c }} aria-hidden />}
                              {o.label}
                            </a>
                          </li>
                        ))}
                      </ul>
                    </div>
                  )}
                </div>
              </aside>
            )}

            <div className="min-w-0">
              {pageItems.length > 0 ? (
                <div className="grid grid-cols-2 gap-x-3 gap-y-6 sm:grid-cols-3 sm:gap-x-4 xl:grid-cols-4">
                  {pageItems.map((p) => (
                    <ProductCard key={p.id} p={p} store={store} preview={preview} />
                  ))}
                </div>
              ) : (
                <div className="rounded-xl bg-slate-50 p-10 text-center">
                  <p className="font-display text-xl font-bold text-domu-navy">{products.length ? 'Nenhum produto encontrado.' : 'Os produtos da loja aparecem aqui.'}</p>
                  {products.length > 0 && (
                    <a href={nav('?#produtos')} className="mt-4 inline-flex min-h-[44px] items-center rounded-lg bg-domu-navy px-5 text-sm font-semibold text-white">
                      Ver todos os produtos
                    </a>
                  )}
                </div>
              )}

              {pages > 1 && (
                <nav aria-label="Páginas" className="mt-10 flex items-center justify-center gap-1">
                  {page > 1 && (
                    <a
                      href={nav(listHref({ pagina: page - 1 }))}
                      aria-label="Página anterior"
                      className="flex h-10 w-10 items-center justify-center rounded-lg text-slate-600 hover:bg-slate-100"
                    >
                      <ArrowLeft className="h-4 w-4" aria-hidden />
                    </a>
                  )}
                  {Array.from({ length: pages }, (_, i) => i + 1)
                    .filter((n) => n === 1 || n === pages || Math.abs(n - page) <= 1)
                    .map((n, i, arr) => (
                      <span key={n} className="flex items-center gap-1">
                        {i > 0 && n - arr[i - 1] > 1 && <span className="px-1 text-slate-400">…</span>}
                        <a
                          href={nav(listHref({ pagina: n }))}
                          aria-current={n === page ? 'page' : undefined}
                          className={`flex h-10 min-w-10 items-center justify-center rounded-lg px-2 text-sm font-semibold ${n === page ? 'bg-domu-navy text-white' : 'text-slate-600 hover:bg-slate-100'}`}
                        >
                          {n}
                        </a>
                      </span>
                    ))}
                  {page < pages && (
                    <a
                      href={nav(listHref({ pagina: page + 1 }))}
                      aria-label="Próxima página"
                      className="flex h-10 w-10 items-center justify-center rounded-lg text-slate-600 hover:bg-slate-100"
                    >
                      <ArrowRight className="h-4 w-4" aria-hidden />
                    </a>
                  )}
                </nav>
              )}
            </div>
          </div>
        </section>
      </main>

      <StoreFooter store={store} products={products} preview={preview} hideCredit={showcase} />
      {hasOwn && !preview && (store.whatsapp || store.demo) && <OrderBar slug={store.slug} storeName={store.name} whatsapp={store.whatsapp ?? ''} />}
    </div>
  );
}

/** Produto de loja parceira que paga comissão (anúncio da própria loja no ML ou na Shopee não é comissão). */
const paysCommission = (p: Product) => !isOwn(p) && p.channel !== 'ML_LOJA' && p.channel !== 'SHOPEE_LOJA';

/** Rodapé da loja (vitrine e páginas de produto): colunas em cima e a faixa final com as lojas onde se compra. */
export function StoreFooter({ store, products, preview = false, hideCredit = false }: { store: Store; products: Product[]; preview?: boolean; hideCredit?: boolean }) {
  const c = store.color;
  const base = `/${store.slug}`;
  const nav = (href: string) => (preview ? undefined : href);
  const filters = buildFilters(products).filter((f) => f.kind !== 'preco');
  const hasOwn = products.some(isOwn);
  const partnerChannels = [...new Set(products.filter((p) => !isOwn(p)).map((p) => p.channel))] as Channel[];
  const partners = partnerChannels.map((ch) => CHANNEL_LABELS[ch]);
  // Anúncio da própria loja no ML ou na Shopee (ML_LOJA, SHOPEE_LOJA) não é comissão.
  const commission = products.some(paysCommission);
  const credit = hideCredit ? undefined : backgroundCredit(store.heroImage);
  const head = 'text-[13px] font-bold uppercase tracking-[.12em] text-white';
  const link = 'inline-flex min-h-[34px] items-center text-sm text-white/65 transition hover:text-white';
  return (
    <footer className="relative isolate mt-4 overflow-hidden bg-domu-navy text-white">
      <div aria-hidden className="pointer-events-none absolute inset-x-0 top-0 -z-10 h-px" style={{ background: `linear-gradient(90deg, transparent, ${c}, transparent)` }} />
      <div className={`${WRAP} pb-8 pt-14`}>
        <div className="grid gap-10 sm:grid-cols-2 lg:grid-cols-[1.4fr_1fr_1fr_1.2fr]">
          <div className="max-w-sm">
            <p className="store-head text-[1.8rem] leading-tight">
              <Accent text={store.name} className="text-white/90" />
            </p>
            {store.tagline && <p className="mt-4 text-sm leading-relaxed text-white/60">{store.tagline}</p>}
          </div>

          <nav aria-label="Na loja">
            <p className={head}>Na loja</p>
            <ul className="mt-4 grid">
              <li>
                <a href={nav(`${base}?#produtos`)} className={link}>
                  Todos os produtos
                </a>
              </li>
              {products.some((p) => discount(p) >= 5) && (
                <li>
                  <a href={nav(`${base}?ordem=maior-desconto#produtos`)} className={link}>
                    Ofertas
                  </a>
                </li>
              )}
              {store.about && (
                <li>
                  <a href={nav(`${base}#sobre`)} className={link}>
                    Sobre a loja
                  </a>
                </li>
              )}
            </ul>
          </nav>

          {filters.length > 0 ? (
            <nav aria-label="Categorias da loja">
              <p className={head}>Categorias</p>
              <ul className="mt-4 grid">
                {filters.slice(0, 6).map((k) => (
                  <li key={k.id}>
                    <a href={nav(`${base}?filtro=${k.id}#produtos`)} className={link}>
                      {k.label}
                    </a>
                  </li>
                ))}
              </ul>
            </nav>
          ) : (
            <div className="hidden lg:block" />
          )}

          <div>
            <p className={head}>Como comprar</p>
            <ul className="mt-4 grid gap-3 text-sm leading-relaxed text-white/65">
              {partners.length > 0 && (
                <li>
                  <span className="font-semibold text-white">Lojas parceiras.</span> Você finaliza a compra na loja oficial, com a entrega e a garantia dela.
                </li>
              )}
              {hasOwn && (
                <li>
                  <span className="font-semibold text-white">Pronta entrega.</span> Os produtos da casa são pedidos pelo WhatsApp.
                </li>
              )}
              {!partners.length && !hasOwn && <li>Os produtos da loja aparecem aqui assim que forem adicionados.</li>}
            </ul>
            {store.whatsapp && (
              <a
                href={preview ? undefined : chatLink(store)}
                target="_blank"
                rel="noopener"
                className="mt-5 inline-flex min-h-[44px] items-center gap-2 rounded-lg bg-[#25D366] px-4 text-sm font-semibold text-white transition hover:bg-[#1EBE5A]"
              >
                <MessageCircle className="h-4 w-4" aria-hidden /> Falar no WhatsApp
              </a>
            )}
          </div>
        </div>

        {/* Faixa final: marca e aviso à esquerda, lojas onde se compra à direita */}
        <div className="mt-12 flex flex-col gap-5 rounded-xl bg-white/[.06] p-5 text-xs text-white/50 sm:p-6 lg:flex-row lg:items-center lg:justify-between">
          <div className="grid gap-1">
            <p>
              © {new Date().getFullYear()} {store.name}.{commission && ' Posso ganhar uma comissão pelas compras feitas nos links das lojas parceiras.'}
              {products.some((p) => p.channel === 'AMAZON') && ' Como participante do Programa de Associados da Amazon, sou remunerado pelas compras qualificadas efetuadas.'}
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
            {preview ? (
              <span className="mt-1 inline-flex items-center gap-1.5 text-white/55">
                Loja criada com <span className="font-display font-bold text-white">Domu</span>
                <span className="-ml-1 font-display font-bold text-sky-300">Sales</span>
              </span>
            ) : (
              <Link href="/" target="_blank" rel="noopener noreferrer" className="mt-1 inline-flex w-fit items-center gap-1.5 text-white/55 transition hover:text-white">
                Loja criada com <span className="font-display font-bold text-white">Domu</span>
                <span className="-ml-1 font-display font-bold text-sky-300">Sales</span>
              </Link>
            )}
          </div>
          {partnerChannels.length > 0 && (
            <div className="shrink-0">
              <p className="mb-2 font-semibold uppercase tracking-[.12em] text-white/70">Você compra na</p>
              <ul className="flex flex-wrap items-center gap-2">
                {partnerChannels.slice(0, 8).map((ch) => (
                  <li key={ch} className="flex items-center gap-1.5 rounded-md bg-white px-2 py-1.5 text-[12px] font-medium text-slate-700">
                    <ChannelIcon channel={ch} size={18} className="!rounded" />
                    {CHANNEL_LABELS[ch]}
                  </li>
                ))}
              </ul>
            </div>
          )}
        </div>
      </div>
    </footer>
  );
}
