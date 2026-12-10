'use client';

import { useEffect, useRef } from 'react';
import Link from 'next/link';
import { ArrowUpRight, Check, X } from 'lucide-react';
import { ChannelIcon } from '@/components/brand';
import { brl, type Product } from '@/lib/demo';
import { CHANNEL_LABELS, type Channel } from '@/lib/channels';

/** Sem link (produtos de exemplo): abre a busca do produto na própria loja parceira. */
function searchUrl(channel: Channel, title: string): string {
  const q = encodeURIComponent(title);
  if (channel === 'SHOPEE') return `https://shopee.com.br/search?keyword=${q}`;
  if (channel === 'MERCADO_LIVRE') return `https://lista.mercadolivre.com.br/${q}`;
  if (channel === 'AMAZON') return `https://www.amazon.com.br/s?k=${q}`;
  if (channel === 'MAGALU') return `https://www.magazineluiza.com.br/busca/${q}/`;
  return `https://www.google.com/search?q=${q}`;
}

const hostOf = (url: string) => {
  try {
    return new URL(url).hostname.replace(/^www\./, '');
  } catch {
    return '';
  }
};

/**
 * Detalhes de um produto do "Em alta" antes de colocar na loja.
 * A API de afiliados da Shopee manda uma foto, preço, comissão, vendas e a loja; a descrição e
 * as outras fotos ficam no anúncio, aberto pelo link.
 */
export function ProductDetail({
  product,
  onClose,
  addHref,
  addLabel,
  aiDescribe,
  save,
}: {
  product: Product | null;
  onClose: () => void;
  addHref: string;
  addLabel: string;
  /** A IA escreve a descrição do produto na loja (GEMINI_API_KEY ligada). */
  aiDescribe: boolean;
  /** Salvar em Meus produtos (para juntar vários antes de criar a loja). */
  save?: { onSave: () => void; saved: boolean; saving: boolean; error?: string };
}) {
  const ref = useRef<HTMLDialogElement>(null);

  useEffect(() => {
    const d = ref.current;
    if (!d) return;
    if (product && !d.open) d.showModal();
    if (!product && d.open) d.close();
  }, [product]);

  const p = product;
  const store = p ? CHANNEL_LABELS[p.channel] : '';
  const discount = p?.oldPrice && p.oldPrice > p.price ? Math.round((1 - p.price / p.oldPrice) * 100) : 0;
  const earn = p && p.commissionPct > 0 ? (p.price * p.commissionPct) / 100 : 0;
  const link = p ? (p.url && p.url !== '#' ? p.url : searchUrl(p.channel, p.title)) : '';

  return (
    <dialog
      ref={ref}
      onClose={onClose}
      onClick={(e) => e.target === ref.current && onClose()}
      aria-labelledby="pd-title"
      className="m-auto w-[min(100%-2rem,60rem)] overflow-hidden rounded-xl bg-white p-0 text-domu-ink shadow-2xl backdrop:bg-domu-navy/60 backdrop:backdrop-blur-sm"
    >
      {p && (
        <div className="grid max-h-[92vh] overflow-y-auto md:grid-cols-[1.05fr_1fr]">
          <div className="flex items-center bg-[#F3F4F7] p-4 sm:p-6">
            <div className="relative w-full overflow-hidden rounded-lg bg-white">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={p.image} alt={p.title} className="aspect-square w-full object-cover" />
              {discount > 0 && <span className="absolute left-3 top-3 rounded-md bg-domu-navy px-2 py-1 text-xs font-bold text-white">-{discount}%</span>}
            </div>
          </div>

          <div className="flex flex-col p-6 sm:p-8">
            <div className="flex items-center justify-between gap-3">
              <span className="inline-flex min-w-0 items-center gap-2 text-[13px] text-slate-500">
                <ChannelIcon channel={p.channel} size={20} className="!rounded" />
                <span className="truncate">{p.seller && p.seller !== store ? `${store} · ${p.seller}` : store}</span>
              </span>
              <button type="button" onClick={onClose} aria-label="Fechar" className="-mr-2 rounded-md p-2 text-slate-400 transition hover:bg-slate-100 hover:text-slate-700">
                <X className="h-5 w-5" aria-hidden />
              </button>
            </div>

            <h2 id="pd-title" className="mt-4 font-display text-2xl font-bold leading-tight text-domu-navy">
              {p.title}
            </h2>

            <div className="mt-5 flex flex-wrap items-baseline gap-x-3 gap-y-1">
              <p className="font-display text-[2.1rem] font-bold leading-none tracking-tight text-domu-navy">{brl(p.price)}</p>
              {discount > 0 && <p className="text-base text-slate-400 line-through">{brl(p.oldPrice!)}</p>}
            </div>

            <dl className="mt-6 divide-y divide-slate-100 border-y border-slate-100 text-sm">
              {earn > 0 && (
                <div className="flex items-center justify-between gap-4 py-3">
                  <dt className="text-slate-500">Você ganha por venda</dt>
                  <dd className="text-right font-semibold text-emerald-700">
                    {brl(earn)} <span className="font-normal text-slate-400">({p.commissionPct}%)</span>
                  </dd>
                </div>
              )}
              {p.sales7d > 0 && (
                <div className="flex items-center justify-between gap-4 py-3">
                  <dt className="text-slate-500">Vendidos na {store}</dt>
                  <dd className="font-semibold tabular-nums text-domu-navy">{p.sales7d.toLocaleString('pt-BR')}</dd>
                </div>
              )}
              <div className="flex items-center justify-between gap-4 py-3">
                <dt className="text-slate-500">Entrega e garantia</dt>
                <dd className="text-right font-semibold text-domu-navy">Pela {store}</dd>
              </div>
            </dl>

            <a
              href={link}
              target="_blank"
              rel="noopener noreferrer"
              className="group mt-6 flex items-center justify-between gap-3 rounded-lg px-4 py-3 ring-1 ring-slate-200 transition hover:ring-domu-blue"
            >
              <span className="min-w-0">
                <span className="block text-sm font-semibold text-domu-navy">Ver o anúncio na {store}</span>
                <span className="block truncate text-xs text-slate-500">Todas as fotos e a descrição completa · {hostOf(link)}</span>
              </span>
              <ArrowUpRight
                className="h-5 w-5 shrink-0 text-slate-400 transition group-hover:-translate-y-0.5 group-hover:translate-x-0.5 group-hover:text-domu-blue"
                aria-hidden
              />
            </a>

            <div className="mt-auto pt-6">
              {save ? (
                <>
                  <button
                    type="button"
                    onClick={save.onSave}
                    disabled={save.saved || save.saving}
                    className={`h-12 min-h-0 w-full text-[15px] ${save.saved ? 'btn-ghost text-emerald-700' : 'btn-primary'} disabled:cursor-default`}
                  >
                    {save.saved ? (
                      <>
                        <Check className="h-4 w-4" aria-hidden /> Salvo em Meus produtos
                      </>
                    ) : save.saving ? (
                      'Salvando…'
                    ) : (
                      'Salvar em Meus produtos'
                    )}
                  </button>
                  {save.error && <p className="mt-2 text-center text-[13px] text-red-600">{save.error}</p>}
                  <Link href={addHref} className="mt-2 block text-center text-[13px] font-semibold text-domu-blue hover:underline">
                    {addLabel}
                  </Link>
                </>
              ) : (
                <Link href={addHref} className="btn-primary h-12 min-h-0 w-full text-[15px]">
                  {addLabel}
                </Link>
              )}
              {aiDescribe && <p className="mt-3 text-center text-xs text-slate-500">Na sua loja, o produto ganha uma descrição escrita pela IA.</p>}
            </div>
          </div>
        </div>
      )}
    </dialog>
  );
}
