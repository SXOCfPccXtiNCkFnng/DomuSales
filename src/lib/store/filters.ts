import { isOwn, type Product } from '@/lib/demo';

/**
 * Filtros da vitrine. Se adaptam aos produtos da loja:
 * - 2 ou mais categorias: filtra por categoria (ex.: Maquiagem, Skincare, Cabelo);
 * - loja de um nicho só (1 categoria): filtra por faixa de preço;
 * - loja com produtos próprios e de parceiras: "Pronta entrega" entra junto.
 * Sem pelo menos 2 opções úteis, não mostra filtro nenhum.
 */

export type StoreFilter = { id: string; label: string; kind: 'categoria' | 'preco' | 'tipo'; test: (p: Product) => boolean };

const plain = (s: string) =>
  s
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '');

const PRICE_BANDS: { id: string; label: string; min: number; max: number }[] = [
  { id: 'ate-50', label: 'Até R$ 50', min: 0, max: 50 },
  { id: '50-a-100', label: 'R$ 50 a R$ 100', min: 50, max: 100 },
  { id: '100-a-200', label: 'R$ 100 a R$ 200', min: 100, max: 200 },
  { id: 'acima-de-200', label: 'Acima de R$ 200', min: 200, max: Infinity },
];

export function buildFilters(products: Product[]): StoreFilter[] {
  const out: StoreFilter[] = [];
  const categories = [...new Set(products.map((p) => p.category).filter(Boolean))];

  if (categories.length >= 2) {
    for (const c of categories) out.push({ id: plain(c), label: c, kind: 'categoria', test: (p) => p.category === c });
  } else {
    const bands = PRICE_BANDS.filter((b) => products.some((p) => p.price >= b.min && p.price < b.max));
    if (bands.length >= 2) for (const b of bands) out.push({ id: b.id, label: b.label, kind: 'preco', test: (p) => p.price >= b.min && p.price < b.max });
  }

  const own = products.filter(isOwn).length;
  if (own > 0 && own < products.length && !out.some((f) => f.label === 'Pronta entrega')) {
    out.push({ id: 'pronta-entrega', label: 'Pronta entrega', kind: 'tipo', test: isOwn });
  }
  return out.length >= 2 || (out.length === 1 && out[0].kind === 'tipo') ? out : [];
}
