import Link from 'next/link';
import { ArrowUpRight, MessageCircle } from 'lucide-react';
import { ChannelBadge, ProductThumb } from '@/components/brand';
import { CHANNEL_LABELS } from '@/lib/channels';
import { brl, isOwn, type Product, type Store } from '@/lib/demo';
import { clickHref } from '@/lib/track';
import VisitBeacon from './VisitBeacon';
import { AddToOrder, OrderBar, StickyOffer } from './OrderCart';
import { storePath } from '@/lib/seo';
import { fontSet } from './fonts';
import { discount, orderLink, ProductRow, StoreFooter, StoreHeader, WRAP } from './StoreView';
import { buildFilters } from '@/lib/store/filters';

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
  const more = [...products.filter((x) => x.id !== p.id && x.category === p.category), ...products.filter((x) => x.id !== p.id && x.category !== p.category)].slice(0, 5);

  return (
    <div className={`min-h-screen bg-domu-paper ${fonts.className}`} style={fonts.style}>
      {!store.demo && <VisitBeacon slug={store.slug} />}
      <StoreHeader store={store} filters={buildFilters(products).filter((f) => f.kind !== 'preco')} />

      <main className={`${WRAP} pb-20 pt-6 lg:pt-10`}>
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

        <article className="mt-6 grid items-start gap-6 lg:grid-cols-[1.25fr_1fr] lg:gap-12">
          <div className="relative overflow-hidden rounded-xl bg-white">
            <ProductThumb product={p} className="aspect-square rounded-xl" sizes="(max-width: 1024px) 100vw, 760px" priority />
            {off > 0 && <span className="absolute left-4 top-4 rounded-md bg-domu-navy px-3 py-1.5 text-sm font-bold text-white">-{off}%</span>}
          </div>

          <div className="flex flex-col rounded-xl bg-white p-6 shadow-[0_1px_2px_rgb(15_23_42/0.06)] sm:p-8 lg:sticky lg:top-24">
            <div>{own ? <span className="text-sm font-semibold text-emerald-700">Pronta entrega</span> : <ChannelBadge channel={p.channel} />}</div>
            <h1 className="store-head mt-4 text-balance text-[1.9rem] leading-tight text-domu-navy sm:text-[2.3rem]">{p.title}</h1>
            <div className="mt-6 flex flex-wrap items-baseline gap-3">
              <p className="font-display text-4xl font-extrabold text-domu-navy">{brl(p.price)}</p>
              {p.oldPrice && <p className="text-lg text-slate-400 line-through">{brl(p.oldPrice)}</p>}
              {off > 0 && <span className="rounded-md bg-emerald-50 px-2.5 py-1 text-xs font-bold text-emerald-700">{off}% off</span>}
            </div>
            {!own && <p className="mt-1 text-[13px] text-slate-500">Preço conferido pela loja. Pode mudar na {CHANNEL_LABELS[p.channel]}.</p>}

            {own && (store.whatsapp || store.demo) ? (
              <div className="mt-8 grid gap-3">
                <AddToOrder slug={store.slug} product={{ id: p.id, title: p.title, price: p.price }} big />
                <a
                  href={orderLink(store, p)}
                  target="_blank"
                  rel="noopener"
                  className="inline-flex w-fit items-center gap-1.5 text-sm font-medium text-slate-600 underline-offset-4 hover:text-domu-navy hover:underline"
                >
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
                target="_blank"
                rel="nofollow sponsored noopener"
                className="mt-8 flex min-h-[56px] items-center justify-center gap-2 rounded-lg px-6 text-base font-semibold text-white transition hover:-translate-y-px hover:brightness-110 active:translate-y-0 active:scale-[.98]"
                style={{ background: c }}
              >
                Ver oferta na {CHANNEL_LABELS[p.channel]} <ArrowUpRight className="h-5 w-5" aria-hidden />
              </a>
            )}

            {p.description && <p className="mt-8 text-[15px] leading-relaxed text-slate-700">{p.description}</p>}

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

        {more.length > 0 && <ProductRow id="parecidos" title="Você também pode gostar" items={more} store={store} preview={false} />}
      </main>

      <StoreFooter store={store} products={products} hideCredit />
      {!own && <StickyOffer slug={store.slug} price={p.price} href={clickHref(p.id, store.slug, 'produto')} label={`Ver na ${CHANNEL_LABELS[p.channel]}`} color={c} />}
      {(store.whatsapp || store.demo) && products.some(isOwn) && <OrderBar slug={store.slug} storeName={store.name} whatsapp={store.whatsapp ?? ''} />}
    </div>
  );
}
