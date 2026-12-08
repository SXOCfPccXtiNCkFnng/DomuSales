import Link from 'next/link';
import { ArrowLeft, ArrowUpRight, MessageCircle } from 'lucide-react';
import { ChannelBadge, ProductThumb } from '@/components/brand';
import { CHANNEL_LABELS } from '@/lib/channels';
import { brl, isOwn, type Product, type Store } from '@/lib/demo';
import { clickHref } from '@/lib/track';
import VisitBeacon from './VisitBeacon';
import { AddToOrder, OrderBar } from './OrderCart';
import { storePath } from '@/lib/seo';
import { fontSet } from './fonts';
import { discount, initials, orderLink, ProductCard, StoreFooter } from './StoreView';

/**
 * Página de um produto da loja (/<loja>/p/<id>-<nome>). Existe principalmente para o Google:
 * cada produto vira uma página com título, preço e foto próprios, que leva para a oferta.
 */
export default function ProductPage({ store, product: p, products }: { store: Store; product: Product; products: Product[] }) {
  const fonts = fontSet(store.font);
  const c = store.color;
  const own = isOwn(p);
  const off = discount(p);
  const home = storePath(store);
  // "Veja também": primeiro da mesma categoria, depois o resto.
  const more = [...products.filter((x) => x.id !== p.id && x.category === p.category), ...products.filter((x) => x.id !== p.id && x.category !== p.category)].slice(0, 4);

  return (
    <div className={`min-h-screen bg-domu-paper ${fonts.className}`} style={fonts.style}>
      {!store.demo && <VisitBeacon slug={store.slug} />}
      <header className="bg-white">
        <div className="mx-auto flex max-w-6xl items-center justify-between gap-3 px-5 py-4 sm:px-8">
          <Link href={home} className="flex min-h-[44px] min-w-0 items-center gap-2.5">
            <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg font-display text-xs font-extrabold text-white" style={{ background: c }}>
              {initials(store.name)}
            </span>
            <span className="truncate text-sm font-semibold text-domu-navy">{store.name}</span>
          </Link>
          <Link href={`${home}#produtos`} className="inline-flex min-h-[40px] shrink-0 items-center gap-1.5 rounded-md px-3 text-sm font-medium text-slate-600 transition hover:bg-slate-100 hover:text-domu-navy">
            <ArrowLeft className="h-4 w-4" aria-hidden /> <span className="hidden sm:inline">Todos os produtos</span>
            <span className="sm:hidden">Produtos</span>
          </Link>
        </div>
      </header>

      <main className="mx-auto max-w-6xl px-5 pb-20 pt-8 sm:px-8 lg:pt-12">
        <nav aria-label="Caminho" className="text-[13px] text-slate-500">
          <ol className="flex flex-wrap items-center gap-1.5">
            <li>
              <Link href={home} className="hover:text-domu-navy">
                {store.name}
              </Link>
            </li>
            {p.category && p.category !== 'Outros' && (
              <>
                <li aria-hidden>/</li>
                <li>{p.category}</li>
              </>
            )}
            <li aria-hidden>/</li>
            <li className="line-clamp-1 text-slate-700">{p.title}</li>
          </ol>
        </nav>

        <article className="mt-6 grid gap-8 lg:grid-cols-[1.05fr_1fr] lg:gap-14">
          <div className="relative">
            <ProductThumb product={p} className="aspect-square rounded-xl" sizes="(max-width: 1024px) 100vw, 560px" priority />
            {off > 0 && <span className="absolute left-4 top-4 rounded-md bg-domu-navy px-3 py-1.5 text-sm font-bold text-white">-{off}%</span>}
          </div>

          <div className="flex flex-col lg:py-4">
            <div>{own ? <span className="text-sm font-semibold text-emerald-700">Pronta entrega</span> : <ChannelBadge channel={p.channel} />}</div>
            <h1 className="store-head mt-4 text-balance text-3xl leading-tight text-domu-navy sm:text-[2.6rem]">
              {p.title}
            </h1>
            <div className="mt-6 flex flex-wrap items-baseline gap-3">
              <p className="font-display text-4xl font-extrabold text-domu-navy">{brl(p.price)}</p>
              {p.oldPrice && <p className="text-lg text-slate-400 line-through">{brl(p.oldPrice)}</p>}
            </div>
            {!own && <p className="mt-1 text-[13px] text-slate-500">Preço conferido pela loja. Pode mudar na {CHANNEL_LABELS[p.channel]}.</p>}

            {own && (store.whatsapp || store.demo) ? (
              <div className="mt-8 grid gap-3">
                <AddToOrder slug={store.slug} product={{ id: p.id, title: p.title, price: p.price }} big />
                <a href={orderLink(store, p)} target="_blank" rel="noopener" className="inline-flex w-fit items-center gap-1.5 text-sm font-medium text-slate-600 underline-offset-4 hover:text-domu-navy hover:underline">
                  <MessageCircle className="h-4 w-4 text-[#25D366]" aria-hidden /> Ou pedir só este no WhatsApp
                </a>
              </div>
            ) : own ? (
              <a
                href={orderLink(store, p)}
                target="_blank"
                rel="noopener"
                className="mt-8 flex min-h-[56px] items-center justify-center gap-2 rounded-lg bg-[#25D366] px-6 text-base font-semibold text-white transition hover:bg-[#1EBE5A] active:scale-[.98] sm:w-fit"
              >
                <MessageCircle className="h-5 w-5" aria-hidden /> Pedir no WhatsApp
              </a>
            ) : (
              <a
                href={clickHref(p.id, store.slug, 'produto')}
                rel="nofollow sponsored"
                className="mt-8 flex min-h-[56px] items-center justify-center gap-2 rounded-lg px-6 text-base font-semibold text-white transition hover:brightness-110 active:scale-[.98] sm:w-fit"
                style={{ background: c }}
              >
                Ver oferta na {CHANNEL_LABELS[p.channel]} <ArrowUpRight className="h-5 w-5" aria-hidden />
              </a>
            )}

            <ul className="mt-8 grid gap-3 border-t border-slate-200 pt-6 text-[15px] leading-relaxed text-slate-600">
              {own ? (
                <>
                  <li>O produto está com a {store.name} e sai rapidinho.</li>
                  <li>Você combina pagamento e entrega direto pelo WhatsApp.</li>
                </>
              ) : (
                <>
                  <li>Você finaliza a compra na {CHANNEL_LABELS[p.channel]}, com a entrega e a garantia dela.</li>
                  <li>Escolhido pela {store.name}. A loja pode ganhar uma comissão por essa compra, sem custo a mais para você.</li>
                </>
              )}
            </ul>
          </div>
        </article>

        {more.length > 0 && (
          <section className="mt-20">
            <h2 className="store-head text-2xl text-domu-navy sm:text-3xl">Veja também</h2>
            <div className="mt-8 grid grid-cols-2 gap-x-4 gap-y-10 sm:grid-cols-3 lg:grid-cols-4">
              {more.map((x) => (
                <ProductCard key={x.id} p={x} store={store} />
              ))}
            </div>
          </section>
        )}
      </main>

      <StoreFooter store={store} products={products} />
      {(store.whatsapp || store.demo) && products.some(isOwn) && <OrderBar slug={store.slug} storeName={store.name} whatsapp={store.whatsapp ?? ''} />}
    </div>
  );
}
