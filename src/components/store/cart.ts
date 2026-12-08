'use client';

import { useCallback, useSyncExternalStore } from 'react';

/**
 * Pedido dos produtos próprios da loja (guardado neste navegador, por loja).
 * O cliente junta vários itens e manda um pedido só pelo WhatsApp da loja.
 */

export type CartItem = { id: string; title: string; price: number; qty: number };

const EVENT = 'ds-pedido';
const key = (slug: string) => `ds_pedido_${slug}`;
const EMPTY: CartItem[] = [];
const cache = new Map<string, { raw: string | null; items: CartItem[] }>();

function read(slug: string): CartItem[] {
  let raw: string | null = null;
  try {
    raw = localStorage.getItem(key(slug));
  } catch {
    return EMPTY;
  }
  const hit = cache.get(slug);
  if (hit && hit.raw === raw) return hit.items;
  let items: CartItem[] = EMPTY;
  try {
    const parsed = JSON.parse(raw || '[]');
    if (Array.isArray(parsed)) items = parsed.filter((i) => i && typeof i.id === 'string' && i.qty > 0).slice(0, 50);
  } catch {
    items = EMPTY;
  }
  cache.set(slug, { raw, items });
  return items;
}

function write(slug: string, items: CartItem[]) {
  try {
    if (items.length) localStorage.setItem(key(slug), JSON.stringify(items));
    else localStorage.removeItem(key(slug));
  } catch {
    /* sem armazenamento: o pedido vale só até fechar a página */
  }
  window.dispatchEvent(new Event(EVENT));
}

function subscribe(cb: () => void) {
  window.addEventListener(EVENT, cb);
  window.addEventListener('storage', cb);
  return () => {
    window.removeEventListener(EVENT, cb);
    window.removeEventListener('storage', cb);
  };
}

export function useCart(slug: string) {
  const items = useSyncExternalStore(
    subscribe,
    () => read(slug),
    () => EMPTY,
  );
  const set = useCallback((next: CartItem[]) => write(slug, next), [slug]);
  const add = useCallback(
    (p: Omit<CartItem, 'qty'>) => {
      const cur = read(slug);
      const found = cur.find((i) => i.id === p.id);
      write(slug, found ? cur.map((i) => (i.id === p.id ? { ...i, qty: Math.min(i.qty + 1, 99) } : i)) : [...cur, { ...p, qty: 1 }]);
    },
    [slug],
  );
  const setQty = useCallback((id: string, qty: number) => set(read(slug).flatMap((i) => (i.id !== id ? [i] : qty > 0 ? [{ ...i, qty: Math.min(qty, 99) }] : []))), [slug, set]);
  const clear = useCallback(() => set([]), [set]);
  const count = items.reduce((n, i) => n + i.qty, 0);
  const total = items.reduce((n, i) => n + i.qty * i.price, 0);
  return { items, add, setQty, clear, count, total };
}

const brl = (v: number) => v.toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' });

/** Mensagem do pedido para o WhatsApp da loja. */
export function orderMessage(storeName: string, items: CartItem[]): string {
  const lines = items.map((i) => `• ${i.qty}× ${i.title} (${brl(i.price)}${i.qty > 1 ? ' cada' : ''})`);
  const total = items.reduce((n, i) => n + i.qty * i.price, 0);
  return `Olá! Quero fazer um pedido na ${storeName}:\n\n${lines.join('\n')}\n\nTotal: ${brl(total)}`;
}
