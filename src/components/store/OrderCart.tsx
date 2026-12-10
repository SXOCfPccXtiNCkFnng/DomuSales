'use client';

import { useState } from 'react';
import { Check, ChevronUp, MessageCircle, Minus, Plus, ShoppingBag, X } from 'lucide-react';
import { orderMessage, useCart } from './cart';

const brl = (v: number) => v.toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' });

type Item = { id: string; title: string; price: number };

/** Botão "Adicionar ao pedido" de um produto próprio. */
export function AddToOrder({ slug, product, big = false }: { slug: string; product: Item; big?: boolean }) {
  const { items, add } = useCart(slug);
  const inCart = items.find((i) => i.id === product.id);
  const [flash, setFlash] = useState(false);
  const onClick = () => {
    add(product);
    setFlash(true);
    setTimeout(() => setFlash(false), 900);
  };
  return (
    <button
      type="button"
      onClick={onClick}
      className={`flex w-full cursor-pointer items-center justify-center gap-1.5 rounded-lg font-semibold transition duration-200 active:scale-[.98] ${
        big ? 'min-h-[56px] px-6 text-base sm:w-fit' : 'mt-3 min-h-[44px] text-[13px]'
      } ${inCart ? 'bg-emerald-50 text-emerald-800 ring-1 ring-emerald-200 hover:bg-emerald-100' : 'bg-[#25D366] text-white hover:bg-[#1EBE5A]'}`}
    >
      {flash ? <Check className="h-4 w-4" aria-hidden /> : inCart ? <Plus className="h-4 w-4" aria-hidden /> : <ShoppingBag className="h-4 w-4" aria-hidden />}
      {inCart ? `No pedido (${inCart.qty}) · adicionar mais` : 'Adicionar ao pedido'}
    </button>
  );
}

/** Barra do pedido, fixa embaixo da tela: lista, quantidades e envio pelo WhatsApp. */
export function OrderBar({ slug, storeName, whatsapp }: { slug: string; storeName: string; whatsapp: string }) {
  const { items, setQty, clear, count, total } = useCart(slug);
  const [open, setOpen] = useState(false);
  if (!count) return null;
  const href = `https://wa.me/${whatsapp}?text=${encodeURIComponent(orderMessage(storeName, items))}`;

  return (
    <>
      {/* Espaço no fim da página para a barra não cobrir o rodapé. */}
      <div aria-hidden className="h-24" />
      <div className="fixed inset-x-0 bottom-0 z-40 px-3 pb-3 sm:px-5 sm:pb-5" role="region" aria-label="Seu pedido">
        <div className="mx-auto max-w-xl overflow-hidden rounded-xl bg-domu-navy text-white shadow-2xl">
          {open && (
            <div className="max-h-[50vh] overflow-y-auto border-b border-white/10 p-4">
              <div className="flex items-center justify-between">
                <p className="text-sm font-semibold">Seu pedido</p>
                <button type="button" onClick={clear} className="text-xs text-white/60 underline-offset-2 hover:text-white hover:underline">
                  Esvaziar
                </button>
              </div>
              <ul className="mt-3 grid gap-2">
                {items.map((i) => (
                  <li key={i.id} className="flex items-center gap-3">
                    <div className="min-w-0 flex-1">
                      <p className="truncate text-sm">{i.title}</p>
                      <p className="text-xs text-white/60 tabular-nums">{brl(i.price * i.qty)}</p>
                    </div>
                    <div className="flex items-center gap-1 rounded-md bg-white/10">
                      <button
                        type="button"
                        onClick={() => setQty(i.id, i.qty - 1)}
                        aria-label={i.qty === 1 ? `Tirar ${i.title}` : `Diminuir ${i.title}`}
                        className="flex h-9 w-9 items-center justify-center rounded-md hover:bg-white/10"
                      >
                        {i.qty === 1 ? <X className="h-3.5 w-3.5" aria-hidden /> : <Minus className="h-3.5 w-3.5" aria-hidden />}
                      </button>
                      <span className="w-5 text-center text-sm tabular-nums" aria-live="polite">
                        {i.qty}
                      </span>
                      <button
                        type="button"
                        onClick={() => setQty(i.id, i.qty + 1)}
                        aria-label={`Aumentar ${i.title}`}
                        className="flex h-9 w-9 items-center justify-center rounded-md hover:bg-white/10"
                      >
                        <Plus className="h-3.5 w-3.5" aria-hidden />
                      </button>
                    </div>
                  </li>
                ))}
              </ul>
            </div>
          )}
          <div className="flex items-center gap-3 p-3 pl-4">
            <button type="button" onClick={() => setOpen((v) => !v)} aria-expanded={open} className="flex min-w-0 flex-1 items-center gap-2 text-left">
              <ChevronUp className={`h-4 w-4 shrink-0 transition-transform ${open ? 'rotate-180' : ''}`} aria-hidden />
              <span className="min-w-0">
                <span className="block text-sm font-semibold">
                  {count} {count === 1 ? 'item' : 'itens'} · <span className="tabular-nums">{brl(total)}</span>
                </span>
                <span className="block text-xs text-white/60">{open ? 'Toque para fechar' : 'Ver pedido'}</span>
              </span>
            </button>
            <a
              href={href}
              target="_blank"
              rel="noopener"
              onClick={() => setTimeout(clear, 500)}
              className="flex min-h-[44px] shrink-0 items-center gap-2 rounded-lg bg-[#25D366] px-4 text-sm font-semibold text-white transition hover:bg-[#1EBE5A] active:scale-[.98]"
            >
              <MessageCircle className="h-4 w-4" aria-hidden /> Enviar pedido
            </a>
          </div>
        </div>
      </div>
    </>
  );
}

/**
 * Barra fixa no celular, na página de um produto de loja parceira: preço e botão da oferta sempre
 * à mão. Some quando há itens no pedido (a barra do pedido ocupa o mesmo lugar).
 */
export function StickyOffer({ slug, price, href, label, color }: { slug: string; price: number; href: string; label: string; color: string }) {
  const { count } = useCart(slug);
  if (count) return null;
  return (
    <>
      <div aria-hidden className="h-20 md:hidden" />
      <div className="fixed inset-x-0 bottom-0 z-40 border-t border-slate-200 bg-white/95 px-4 py-3 backdrop-blur md:hidden">
        <div className="flex items-center gap-3">
          <p className="font-display text-lg font-bold text-domu-navy">{brl(price)}</p>
          <a
            href={href}
            target="_blank"
            rel="nofollow sponsored noopener"
            className="ml-auto flex min-h-[48px] flex-1 items-center justify-center gap-1.5 rounded-lg px-4 text-[15px] font-semibold text-white active:scale-[.98]"
            style={{ background: color }}
          >
            {label}
          </a>
        </div>
      </div>
    </>
  );
}
