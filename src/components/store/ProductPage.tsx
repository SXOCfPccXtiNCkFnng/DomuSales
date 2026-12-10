import Link from 'next/link';
import { ArrowUpRight, ChevronRight, MessageCircle, ShieldCheck } from 'lucide-react';
import { ChannelIcon, ProductThumb } from '@/components/brand';
import { CHANNEL_LABELS } from '@/lib/channels';
import { brl, isOwn, type Product, type Store } from '@/lib/demo';
import { clickHref } from '@/lib/track';
import VisitBeacon from './VisitBeacon';
import { AddToOrder, OrderBar, StickyOffer } from './OrderCart';
import { storePath } from '@/lib/seo';
import { fontSet } from './fonts';
import { Benefits, discount, orderLink, ProductRow, StoreFooter, StoreHeader, WRAP } from './StoreView';
import { buildFilters } from '@/lib/store/filters';

/**
 * Página de um produto da loja (/<loja>/p/<id>-<nome>). Existe principalmente para o Google:
 * cada produto vira uma página com título, preço e foto próprios, que leva para a oferta.
 *
 * Estrutura dos modelos de e-commerce (Figma, dez/2026): caminho, foto grande à esquerda e quadro de
 * compra à direita, faixa de vantagens, descrição ao lado dos detalhes e "Você também pode gostar".
 */
export default function ProductPage({ store, product: p, products }: { store: Store; product: Product; products: Product[] }) {
  const fonts = fontSet(store.font);
  const c = store.color;
  const own = isOwn(p);
  const off = discount(p);
  const home = storePath(store);
  const filters = buildFilters(products).filter((f) => f.kind !== 'preco');
  const catFilter = p.category ? filters.find((f) => f.kind === 'categoria' && f.label === p.category) : undefined;
  // "Você também pode gostar": primeiro da mesma categoria, depois o resto.
  const more = [...products.filter((x) => x.id !== p.id && x.category === p.category), ...products.filter((x) => x.id !== p.id && x.category !== p.category)].slice(0, 8);
  const seller = own ? store.name : CHANNEL_LABELS[p.channel];
  const details: [string, string][] = [
    ['Loja', store.name],
    ...(p.category && p.category !== 'Outros' ? ([['Categoria', p.category]] as [string, string][]) : []),
    ['Preço', brl(p.price)],
    ...(p.oldPrice ? ([['Preço anterior', brl(p.oldPrice)]] as [string, string][]) : []),
    ...(off > 0 ? ([['Desconto', `${off}%`]] as [string, string][]) : []),
    [own ? 'Entrega' : 'Vendido e entregue por', own ? 'Combinada pelo WhatsApp' : seller],
  ];

  return (
    <div className={`min-h-screen bg-white ${fonts.className}`} style={fonts.style}>
      {!store.demo && <VisitBeacon slug={store.slug} />}
      <StoreHeader store={store} filters={filters} deals={products.filter((x) => discount(x) >= 5).length >= 2} />

      <main className="pb-20">
        <div className={`${WRAP} pt-5 lg:pt-8`}>
          <nav aria-label="Caminho" className="text-[13px] text-slate-500">
            <ol className="flex flex-wrap items-center gap-1">
              <li>
                <Link href={home} className="inline-flex min-h-[32px] items-center hover:text-domu-navy">
                  Início
                </Link>
              </li>
              {p.category && p.category !== 'Outros' && (
                <>
                  <ChevronRight className="h-3.5 w-3.5 text-slate-300" aria-hidden />
                  <li>
                    {catFilter ? (
                      <Link href={`${home}?filtro=${catFilter.id}#produtos`} className="inline-flex min-h-[32px] items-center hover:text-domu-navy">
                        {p.category}
                      </Link>
                    ) : (
                      p.category
                    )}
                  </li>
                </>
              )}
              <ChevronRight className="h-3.5 w-3.5 text-slate-300" aria-hidden />
              <li className="line-clamp-1 text-slate-700">{p.title}</li>
            </ol>
          </nav>

          <article className="mt-4 grid items-start gap-8 lg:grid-cols-[1.2fr_1fr] lg:gap-14">
            <div className="relative overflow-hidden rounded-xl bg-slate-50">
              <ProductThumb product={p} className="aspect-square rounded-xl" sizes="(max-width: 1024px) 100vw, 760px" priority />
              {off > 0 && <span className="absolute left-4 top-4 rounded-md bg-domu-navy px-3 py-1.5 text-sm font-bold text-white">-{off}%</span>}
            </div>

            <div className="flex flex-col lg:sticky lg:top-36">
              <div className="flex flex-wrap items-center gap-2 text-[12px] font-semibold uppercase tracking-wide">
                {own ? (
                  <span className="inline-flex items-center gap-1.5 rounded-md bg-emerald-50 px-2.5 py-1 text-emerald-700">
                    <span className="h-1.5 w-1.5 rounded-sm bg-emerald-500" /> Pronta entrega
                  </span>
                ) : (
                  <span className="inline-flex items-center gap-1.5 rounded-md bg-slate-100 px-2 py-1 text-slate-600">
                    <ChannelIcon channel={p.channel} size={16} className="!rounded" /> {CHANNEL_LABELS[p.channel]}
                  </span>
                )}
                {p.category && p.category !== 'Outros' && <span className="text-slate-400">{p.category}</span>}
              </div>

              <h1 className="store-head mt-4 text-balance text-[1.9rem] leading-tight text-domu-navy sm:text-[2.4rem]">{p.title}</h1>

              <div className="mt-6 border-y border-slate-200 py-5">
                {p.oldPrice && (
                  <p className="text-sm text-slate-500">
                    De <span className="line-through">{brl(p.oldPrice)}</span> por
                  </p>
                )}
                <div className="flex flex-wrap items-baseline gap-3">
                  <p className="font-display text-[2.6rem] font-extrabold leading-tight text-domu-navy">{brl(p.price)}</p>
                  {off > 0 && <span className="rounded-md bg-emerald-50 px-2.5 py-1 text-xs font-bold text-emerald-700">{off}% off</span>}
                </div>
                {!own && <p className="mt-1 text-[13px] text-slate-500">Preço conferido pela loja. Pode mudar na {CHANNEL_LABELS[p.channel]}.</p>}
              </div>

              {own && (store.whatsapp || store.demo) ? (
                <div className="mt-6 grid gap-3">
                  <AddToOrder slug={store.slug} product={{ id: p.id, title: p.title, price: p.price }} big />
                  <a
                    href={orderLink(store, p)}
                    target="_blank"
                    rel="noopener"
                    className="inline-flex min-h-[44px] w-fit items-center gap-1.5 text-sm font-medium text-slate-600 underline-offset-4 hover:text-domu-navy hover:underline"
                  >
                    <MessageCircle className="h-4 w-4 text-[#25D366]" aria-hidden /> Ou pedir só este no WhatsApp
                  </a>
                </div>
              ) : own ? (
                <a
                  href={orderLink(store, p)}
                  target="_blank"
                  rel="noopener"
                  className="mt-6 flex min-h-[56px] items-center justify-center gap-2 rounded-lg bg-[#25D366] px-6 text-base font-semibold text-white transition hover:bg-[#1EBE5A] active:scale-[.98]"
                >
                  <MessageCircle className="h-5 w-5" aria-hidden /> Pedir no WhatsApp
                </a>
              ) : (
                <a
                  href={clickHref(p.id, store.slug, 'produto')}
                  target="_blank"
                  rel="nofollow sponsored noopener"
                  className="mt-6 flex min-h-[56px] items-center justify-center gap-2 rounded-lg px-6 text-base font-semibold uppercase tracking-wide text-white transition hover:-translate-y-px hover:brightness-110 active:translate-y-0 active:scale-[.98]"
                  style={{ background: c }}
                >
                  Comprar na {CHANNEL_LABELS[p.channel]} <ArrowUpRight className="h-5 w-5" aria-hidden />
                </a>
              )}

              <div className="mt-6 flex gap-3 rounded-xl bg-slate-50 p-4 text-[14px] leading-relaxed text-slate-600">
                <ShieldCheck className="mt-0.5 h-5 w-5 shrink-0" style={{ color: c }} aria-hidden />
                {own ? (
                  <p>O produto está com a {store.name} e sai rapidinho. Você combina pagamento e entrega direto pelo WhatsApp.</p>
                ) : (
                  <p>
                    Você finaliza a compra na {CHANNEL_LABELS[p.channel]}, com a entrega e a garantia dela. A {store.name} pode ganhar uma comissão por essa compra, sem custo a
                    mais para você.
                  </p>
                )}
              </div>
            </div>
          </article>
        </div>

        <Benefits store={store} products={[p]} />

        <div className={WRAP}>
          <section aria-label="Sobre o produto" className={`grid gap-10 pt-14 ${p.description ? 'lg:grid-cols-[1.3fr_1fr]' : ''}`}>
            {p.description && (
              <div>
                <h2 className="store-head text-2xl uppercase tracking-[.04em] text-domu-navy">Descrição</h2>
                <p className="mt-5 whitespace-pre-line text-[16px] leading-relaxed text-slate-700">{p.description}</p>
              </div>
            )}
            <div>
              <h2 className="store-head text-2xl uppercase tracking-[.04em] text-domu-navy">Detalhes do produto</h2>
              <dl className={`mt-5 grid gap-px overflow-hidden rounded-xl bg-slate-200 ring-1 ring-slate-200 ${p.description ? '' : 'sm:grid-cols-2 sm:[&>*:last-child:nth-child(odd)]:col-span-2'}`}>
                {details.map(([k, v]) => (
                  <div key={k} className="grid grid-cols-[42%_1fr] gap-3 bg-white px-4 py-3 text-sm">
                    <dt className="font-semibold text-slate-500">{k}</dt>
                    <dd className="text-slate-800">{v}</dd>
                  </div>
                ))}
              </dl>
            </div>
          </section>

          {more.length > 0 && <ProductRow id="parecidos" title="Você também pode gostar" items={more} store={store} preview={false} />}
        </div>
      </main>

      <StoreFooter store={store} products={products} hideCredit />
      {!own && <StickyOffer slug={store.slug} price={p.price} href={clickHref(p.id, store.slug, 'produto')} label={`Ver na ${CHANNEL_LABELS[p.channel]}`} color={c} />}
      {(store.whatsapp || store.demo) && products.some(isOwn) && <OrderBar slug={store.slug} storeName={store.name} whatsapp={store.whatsapp ?? ''} />}
    </div>
  );
}
