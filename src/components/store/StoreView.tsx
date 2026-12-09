import Image from 'next/image';
import Link from 'next/link';
import { ArrowLeft, ArrowUpRight, Heart, MessageCircle, Package, Search, ShieldCheck } from 'lucide-react';
import { CHANNEL_LABELS } from '@/lib/channels';
import { fontSet } from './fonts';
import { buildFilters, type StoreFilter } from '@/lib/store/filters';
import { productPath } from '@/lib/seo';
import { ChannelBadge, ProductThumb } from '@/components/brand';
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

export function ProductCard({ p, store, preview }: { p: Product; store: Store; preview?: boolean }) {
  const off = discount(p);
  const own = isOwn(p);
  const page = preview ? undefined : productPath(store, p);
  return (
    <div className="group flex min-w-0 flex-col">
      <a href={page} className="block cursor-pointer">
        <div className="relative overflow-hidden rounded-xl">
          <ProductThumb
            product={p}
            className="aspect-[4/5] rounded-xl transition duration-500 group-hover:scale-[1.025]"
            sizes="(max-width: 640px) 50vw, (max-width: 1024px) 33vw, 25vw"
          />
          <div className="absolute left-3 top-3">
            {own ? (
              <span className="inline-flex items-center gap-1 rounded-md bg-white px-2 py-0.5 text-[10px] font-semibold text-emerald-700">
                <span className="h-1.5 w-1.5 rounded-full bg-emerald-500" /> Pronta entrega
              </span>
            ) : (
              <span className="rounded-md bg-white/95 px-1.5 py-1">
                <ChannelBadge channel={p.channel} small />
              </span>
            )}
          </div>
          {off > 0 && <span className="absolute right-3 top-3 rounded-md bg-domu-navy px-2.5 py-1 text-[11px] font-bold text-white">-{off}%</span>}
        </div>
        <p className="mt-3 line-clamp-2 min-h-[2.6rem] text-[15px] font-medium leading-snug text-slate-800 group-hover:text-domu-navy">{p.title}</p>
        <div className="mt-1.5 flex items-baseline gap-2">
          <p className="font-display text-lg font-bold text-domu-navy">{brl(p.price)}</p>
          {p.oldPrice && <p className="text-xs text-slate-400 line-through">{brl(p.oldPrice)}</p>}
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
          href={preview ? undefined : clickHref(p.id, store.slug, 'vitrine')}
          rel="nofollow sponsored"
          className="mt-3 flex min-h-[44px] cursor-pointer items-center justify-center gap-1.5 rounded-lg bg-domu-paper text-[13px] font-semibold text-domu-navy ring-1 ring-slate-200 transition duration-200 hover:bg-domu-navy hover:text-white hover:ring-domu-navy active:scale-[.98]"
        >
          Ver oferta <ArrowUpRight className="h-3.5 w-3.5" aria-hidden />
        </a>
      )}
    </div>
  );
}

const HIGHLIGHT_ICONS = [ShieldCheck, Heart, Package];

/** Texto do topo (nome, frase, busca e categorias), igual nos três estilos. */
function HeroText({
  store,
  title,
  filters,
  q,
  preview,
  nav,
  center = false,
  light = false,
}: {
  store: Store;
  title: string;
  filters: StoreFilter[];
  q: string;
  preview: boolean;
  nav: (href: string) => string | undefined;
  center?: boolean;
  light?: boolean;
}) {
  const c = store.color;
  return (
    <>
      {store.headline && (
        <p className={`text-xs font-semibold uppercase tracking-[.2em] ${light ? '' : 'text-white/70'}`} style={light ? { color: c } : undefined}>
          {store.name}
        </p>
      )}
      <h1
        className={`store-head mt-4 text-balance leading-[1.02] ${light ? 'text-domu-navy' : ''}`}
        style={{ fontSize: `calc(clamp(2.6rem, 5.4vw, ${center ? '4.6rem' : '4.1rem'}) * var(--store-head-scale, 1))` }}
      >
        <Accent text={title} className={light ? '' : 'text-white/90'} />
      </h1>
      {store.tagline && <p className={`mt-5 max-w-lg text-lg leading-relaxed ${light ? 'text-slate-600' : 'text-white/80'} ${center ? 'mx-auto' : ''}`}>{store.tagline}</p>}
      <form
        action={preview ? undefined : '#produtos'}
        method="get"
        className={`mt-8 flex h-14 w-full max-w-lg items-center gap-3 rounded-lg bg-white pl-5 pr-2 text-slate-700 ${light ? 'ring-1 ring-slate-200' : 'shadow-[0_20px_50px_-20px_rgba(0,0,0,.6)]'} ${center ? 'mx-auto' : ''}`}
      >
        <Search className="h-4 w-4 shrink-0 text-slate-400" aria-hidden />
        <label htmlFor="busca" className="sr-only">
          Buscar produto
        </label>
        <input id="busca" name="q" defaultValue={q} placeholder="Buscar produto" readOnly={preview} className="h-full w-full bg-transparent text-[15px] outline-none" />
        <button
          type={preview ? 'button' : 'submit'}
          className="hidden h-10 shrink-0 items-center rounded-lg px-5 text-sm font-semibold text-white transition hover:brightness-110 sm:flex"
          style={{ background: c }}
        >
          Buscar
        </button>
      </form>
      {filters.length > 0 && (
        <div className={`mt-6 flex flex-wrap gap-2 ${center ? 'justify-center' : ''}`}>
          {filters.map((k) => (
            <a
              key={k.id}
              href={nav(`?filtro=${k.id}#produtos`)}
              className={`flex min-h-[40px] cursor-pointer items-center rounded-lg px-4 text-sm font-medium transition ${
                light
                  ? 'bg-slate-100 text-slate-700 hover:bg-domu-navy hover:text-white'
                  : 'bg-white/10 text-white ring-1 ring-white/20 backdrop-blur hover:bg-white hover:text-domu-navy'
              }`}
            >
              {k.label}
            </a>
          ))}
        </div>
      )}
    </>
  );
}

export default function StoreView({
  store,
  products,
  q = '',
  filtro = '',
  preview = false,
}: {
  store: Store;
  products: Product[];
  q?: string;
  /** Filtro ativo (id de lib/store/filters.ts). */
  filtro?: string;
  preview?: boolean;
}) {
  const featured = products.length ? products.reduce((a, b) => (discount(b) > discount(a) ? b : a), products[0]) : undefined;
  const collage = products.filter((p) => p.id !== featured?.id).slice(0, 3);
  const filters = buildFilters(products);
  const active = filters.find((f) => f.id === filtro);
  // No topo só entram categorias; faixa de preço fica na lista de produtos.
  const heroFilters = filters.filter((f) => f.kind !== 'preco');
  const term = slugify(q.trim());
  const shown = products.filter((p) => (!active || active.test(p)) && (!term || slugify(p.title).includes(term)));
  const c = store.color;
  const hero = store.heroImage;
  const heroRemote = Boolean(hero && !hero.startsWith('/'));
  const credit = backgroundCredit(hero);
  const highlights = (store.highlights ?? []).filter((h) => h.title).slice(0, 3);
  const title = store.headline?.trim() || store.name;
  const nav = (href: string) => (preview ? undefined : href);
  const style = store.heroStyle ?? 'classico';
  const light = style === 'dividido';
  const fonts = fontSet(store.font);
  const hasOwn = products.some(isOwn);
  const partners = [...new Set(products.filter((p) => !isOwn(p)).map((p) => CHANNEL_LABELS[p.channel]))];

  return (
    <div className={`min-h-screen bg-domu-paper ${fonts.className}`} style={fonts.style}>
      {!preview && !store.demo && <VisitBeacon slug={store.slug} />}
      {store.demo && !preview && (
        <div className="relative z-10 bg-black text-white">
          <div className="mx-auto flex min-h-[48px] max-w-6xl items-center justify-between gap-3 px-5 text-[13px] sm:px-8">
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

      {/* TOPO: três estilos (look.ts) */}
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
            <>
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
              {style === 'classico' && (
                <div aria-hidden className="pointer-events-none absolute -right-24 top-1/2 -z-10 h-[420px] w-[420px] -translate-y-1/2 rounded-full border border-white/10" />
              )}
            </>
          ))}

        <div className="relative mx-auto max-w-6xl px-5 sm:px-8">
          <div className="flex items-center justify-between py-5">
            <div className="flex min-w-0 items-center gap-2.5">
              <StoreMark name={store.name} color={c} />
              {!markShowsFullName(store.name) && <span className={`truncate text-sm font-semibold ${light ? 'text-domu-navy' : 'text-white/90'}`}>{store.name}</span>}
            </div>
            <nav aria-label="Loja" className="flex items-center gap-1 text-sm font-medium">
              <a
                href={nav('#produtos')}
                className={`hidden min-h-[40px] items-center rounded-md px-3 transition sm:flex ${light ? 'text-slate-600 hover:bg-slate-100 hover:text-domu-navy' : 'text-white/80 hover:bg-white/10 hover:text-white'}`}
              >
                Produtos
              </a>
              {store.about && (
                <a
                  href={nav('#sobre')}
                  className={`hidden min-h-[40px] items-center rounded-md px-3 transition sm:flex ${light ? 'text-slate-600 hover:bg-slate-100 hover:text-domu-navy' : 'text-white/80 hover:bg-white/10 hover:text-white'}`}
                >
                  Sobre
                </a>
              )}
              {store.whatsapp && (
                <a
                  href={preview ? undefined : `https://wa.me/${store.whatsapp}`}
                  target="_blank"
                  rel="noopener"
                  className={`ml-1 flex min-h-[40px] items-center gap-1.5 rounded-md px-3 font-semibold transition ${light ? 'bg-domu-navy text-white hover:bg-domu-navy-2' : 'bg-white/10 text-white ring-1 ring-white/15 backdrop-blur hover:bg-white/20'}`}
                >
                  <MessageCircle className="h-4 w-4" aria-hidden /> <span className="hidden sm:inline">WhatsApp</span>
                </a>
              )}
            </nav>
          </div>

          {style === 'centro' ? (
            <div
              className={`mx-auto flex max-w-3xl flex-col items-center text-center ${hero ? 'min-h-[500px] justify-center pb-24 pt-10 lg:min-h-[580px]' : 'pb-20 pt-14 lg:pb-28 lg:pt-20'}`}
            >
              <HeroText store={store} title={title} filters={heroFilters} q={q} preview={preview} nav={nav} center />
            </div>
          ) : style === 'dividido' ? (
            <div className="grid items-center gap-10 pb-14 pt-6 lg:grid-cols-[1fr_1fr] lg:gap-14 lg:pb-20 lg:pt-10">
              <div className="max-w-xl">
                <HeroText store={store} title={title} filters={heroFilters} q={q} preview={preview} nav={nav} light />
              </div>
              <div className="relative">
                {hero ? (
                  <div className="relative aspect-[4/3] overflow-hidden rounded-xl lg:aspect-[4/5] lg:max-h-[560px] lg:w-full">
                    <Image src={hero} alt="" fill priority sizes="(max-width: 1024px) 100vw, 50vw" unoptimized={heroRemote} className="object-cover" />
                  </div>
                ) : (
                  <div className="grid aspect-[4/3] grid-cols-2 gap-3 rounded-xl p-3 lg:aspect-[4/5] lg:max-h-[560px]" style={{ background: `${c}14` }}>
                    {(collage.length ? collage : products).slice(0, 2).map((p, i) => (
                      <ProductThumb key={p.id} product={p} className={`h-full rounded-lg ${i === 1 ? 'mt-10' : 'mb-10'}`} sizes="280px" priority />
                    ))}
                  </div>
                )}
              </div>
            </div>
          ) : (
            <div className={`grid items-center gap-12 lg:grid-cols-[1.15fr_1fr] ${hero ? 'min-h-[520px] pb-20 pt-10 lg:min-h-[600px]' : 'pb-16 pt-8 lg:pb-24 lg:pt-12'}`}>
              <div className="max-w-xl">
                <HeroText store={store} title={title} filters={heroFilters} q={q} preview={preview} nav={nav} />
              </div>
              {/* Sem imagem de fundo: colagem de produtos */}
              {!hero && (
                <div className="relative hidden h-[440px] lg:block">
                  {collage[0] && (
                    <div className="absolute right-0 top-0 w-[58%]">
                      <ProductThumb product={collage[0]} className="aspect-[4/5] rounded-xl shadow-[0_40px_80px_-30px_rgba(0,0,0,.7)]" sizes="320px" priority />
                    </div>
                  )}
                  {collage[1] && (
                    <div className="absolute bottom-0 left-0 w-[46%]">
                      <ProductThumb product={collage[1]} className="aspect-square rounded-xl shadow-[0_40px_80px_-30px_rgba(0,0,0,.7)]" sizes="260px" priority />
                    </div>
                  )}
                </div>
              )}
            </div>
          )}
        </div>
      </header>

      {/* Destaques */}
      {highlights.length > 0 && (
        <div className="border-b border-slate-200 bg-white">
          <ul
            className={`mx-auto grid max-w-6xl gap-4 px-5 py-10 sm:gap-5 sm:px-8 sm:py-12 ${highlights.length === 3 ? 'sm:grid-cols-3' : highlights.length === 2 ? 'sm:grid-cols-2' : ''}`}
          >
            {highlights.map((h, i) => {
              const Icon = HIGHLIGHT_ICONS[i % HIGHLIGHT_ICONS.length];
              return (
                <li key={h.title} className="flex gap-4 rounded-xl bg-slate-50/80 p-5 sm:flex-col sm:gap-4 sm:p-6">
                  <span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl text-white sm:h-14 sm:w-14" style={{ background: c }}>
                    <Icon className="h-5 w-5 sm:h-6 sm:w-6" aria-hidden />
                  </span>
                  <div className="min-w-0">
                    <p className="store-head !tracking-normal text-domu-navy" style={{ fontSize: 'calc(1.15rem * var(--store-head-scale, 1))' }}>
                      {h.title}
                    </p>
                    {h.text && <p className="mt-2 text-[15px] leading-relaxed text-slate-600">{h.text}</p>}
                  </div>
                </li>
              );
            })}
          </ul>
        </div>
      )}

      <main className="mx-auto max-w-6xl px-5 pb-20 sm:px-8">
        {/* Destaque da semana */}
        {featured && products.length > 3 && (
          <section className="pt-14">
            <a
              href={preview ? undefined : isOwn(featured) ? orderLink(store, featured) : clickHref(featured.id, store.slug, 'destaque')}
              rel="nofollow sponsored"
              className="group grid cursor-pointer overflow-hidden rounded-xl bg-white shadow-card transition duration-300 hover:shadow-lift md:grid-cols-2"
            >
              <ProductThumb product={featured} className="aspect-[4/3] rounded-none md:aspect-auto md:min-h-[380px]" sizes="(max-width: 768px) 100vw, 50vw" />
              <div className="flex flex-col justify-center p-8 sm:p-12">
                <p className="text-xs font-semibold uppercase tracking-[.2em]" style={{ color: c }}>
                  Destaque da semana
                </p>
                <h2 className="store-head mt-3 text-3xl leading-tight text-domu-navy sm:text-4xl">{featured.title}</h2>
                <div className="mt-4">
                  <ChannelBadge channel={featured.channel} />
                </div>
                <div className="mt-6 flex items-baseline gap-3">
                  <p className="font-display text-4xl font-extrabold text-domu-navy">{brl(featured.price)}</p>
                  {featured.oldPrice && <p className="text-base text-slate-400 line-through">{brl(featured.oldPrice)}</p>}
                  {discount(featured) > 0 && <span className="rounded-md bg-emerald-50 px-2.5 py-1 text-xs font-bold text-emerald-700">-{discount(featured)}%</span>}
                </div>
                <span className="mt-8 inline-flex w-fit items-center gap-3 rounded-lg bg-domu-navy py-2 pl-6 pr-2 text-[15px] font-semibold text-white transition group-hover:bg-domu-navy-2">
                  {isOwn(featured) ? 'Pedir no WhatsApp' : 'Ver oferta'}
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

        {/* Todos os produtos */}
        <section id="produtos" className="scroll-mt-6 pt-16">
          <div className="flex flex-col gap-5 border-b border-slate-200 pb-5 sm:flex-row sm:items-end sm:justify-between">
            <div>
              <h2 className="store-head text-3xl text-domu-navy">{q ? `Resultados para “${q}”` : active?.label || 'Todos os produtos'}</h2>
              <p className="mt-1 text-sm text-slate-500">
                {shown.length} {shown.length === 1 ? 'produto' : 'produtos'}
              </p>
            </div>
            {filters.length > 0 && (
              <nav aria-label="Filtros" className="flex flex-wrap gap-2">
                {[null, ...filters].map((k) => {
                  const on = (k?.id ?? '') === (active?.id ?? '') && !q;
                  return (
                    <a
                      key={k?.id ?? 'tudo'}
                      href={nav(k ? `?filtro=${k.id}#produtos` : '?#produtos')}
                      aria-current={on ? 'page' : undefined}
                      className={`flex min-h-[40px] cursor-pointer items-center rounded-lg px-4 text-sm font-medium transition ${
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
          {shown.length > 0 ? (
            <div className="mt-8 grid grid-cols-2 gap-x-4 gap-y-10 sm:grid-cols-3 lg:grid-cols-4">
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
          <section id="sobre" className="mt-20 grid scroll-mt-6 gap-8 rounded-xl bg-white p-8 shadow-card sm:p-12 lg:grid-cols-[1fr_1.4fr] lg:gap-16">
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

      <StoreFooter store={store} products={products} preview={preview} />
      {hasOwn && !preview && (store.whatsapp || store.demo) && <OrderBar slug={store.slug} storeName={store.name} whatsapp={store.whatsapp ?? ''} />}
    </div>
  );
}

/** Rodapé da loja (vitrine e páginas de produto). */
export function StoreFooter({ store, products, preview = false }: { store: Store; products: Product[]; preview?: boolean }) {
  const c = store.color;
  const base = `/${store.slug}`;
  const nav = (href: string) => (preview ? undefined : href);
  const filters = buildFilters(products);
  const hasOwn = products.some(isOwn);
  const partners = [...new Set(products.filter((p) => !isOwn(p)).map((p) => CHANNEL_LABELS[p.channel]))];
  const credit = backgroundCredit(store.heroImage);
  return (
    <footer className="relative isolate overflow-hidden bg-domu-navy text-white">
      <div aria-hidden className="pointer-events-none absolute inset-x-0 top-0 -z-10 h-px" style={{ background: `linear-gradient(90deg, transparent, ${c}, transparent)` }} />
      <div aria-hidden className="pointer-events-none absolute inset-0 -z-10" style={{ background: `radial-gradient(50% 80% at 0% 0%, ${c}26, transparent 70%)` }} />
      <div className="mx-auto max-w-6xl px-5 pb-8 pt-16 sm:px-8">
        <div className="grid gap-12 lg:grid-cols-[1.5fr_1fr_1fr]">
          <div className="max-w-sm">
            <div className="flex min-w-0 items-center gap-2.5">
              <StoreMark name={store.name} color={c} size="lg" />
              {!markShowsFullName(store.name) && <span className="store-head truncate text-xl !tracking-normal">{store.name}</span>}
            </div>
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
              © {new Date().getFullYear()} {store.name}.{partners.length > 0 && ' Posso ganhar uma comissão pelas compras feitas nos links das lojas parceiras.'}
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
