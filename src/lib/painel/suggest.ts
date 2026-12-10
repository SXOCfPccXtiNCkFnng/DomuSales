import { detectThemes, themeById } from '@/lib/store/themes';
import type { PanelProduct } from './queries';

/**
 * Atalhos de busca "Para a sua loja" no Em alta: saem do que a pessoa já vende.
 * 1. Os produtos com mais cliques nas lojas dela (o que o público dela procura).
 * 2. As categorias que ela usa.
 * 3. As categorias do nicho da loja (detectado pelo nome e pelos produtos).
 */

const STOP = new Set(['para', 'com', 'sem', 'kit', 'de', 'da', 'do', 'das', 'dos', 'e', 'em', 'a', 'o', 'peças', 'pecas', 'novo', 'nova', 'original']);

/** Palavra principal do nome do produto ("Fone de ouvido sem fio" → "fone de ouvido"). */
function keyOf(title: string): string | null {
  const words = title
    .toLowerCase()
    .replace(/[^\p{L}\p{N}\s-]/gu, ' ')
    .split(/\s+/)
    .filter(Boolean);
  const first = words.findIndex((w) => w.length >= 3 && !STOP.has(w) && !/^\d/.test(w));
  if (first < 0) return null;
  // Junta "de X" quando faz parte do nome ("fone de ouvido", "kit de pincéis").
  const out = [words[first]];
  if (words[first + 1] === 'de' && words[first + 2] && !STOP.has(words[first + 2])) out.push('de', words[first + 2]);
  return out.join(' ');
}

export function suggestSearches(products: PanelProduct[], storeNames: string[], max = 8): string[] {
  const seen = new Set<string>();
  const out: string[] = [];
  const add = (v: string | null | undefined) => {
    const s = v?.trim().toLowerCase();
    if (!s || s.length < 3 || s.length > 40 || seen.has(s) || s === 'shopee') return;
    seen.add(s);
    out.push(s);
  };

  // Produtos de parceiros com mais cliques primeiro.
  const partner = products.filter((p) => p.channel !== 'ESTOQUE_PROPRIO' && p.channel !== 'PRESENCIAL' && p.channel !== 'ML_LOJA' && p.channel !== 'SHOPEE_LOJA');
  [...partner]
    .sort((a, b) => b.clicks7d - a.clicks7d)
    .filter((p) => p.clicks7d > 0)
    .slice(0, 3)
    .forEach((p) => add(keyOf(p.title)));

  // Categorias que ela usa, das mais frequentes.
  const counts = new Map<string, number>();
  for (const p of partner) if (p.category) counts.set(p.category, (counts.get(p.category) ?? 0) + 1);
  [...counts.entries()].sort((a, b) => b[1] - a[1]).forEach(([c]) => add(c));

  // Nicho da loja.
  const themes = detectThemes({ name: storeNames.join(' '), products: partner.map((p) => ({ title: p.title, category: p.category })) });
  for (const id of themes.filter((t) => t !== 'achados').slice(0, 2)) themeById(id).subcats.forEach(add);

  // Produtos sem cliques ainda, para completar.
  partner.forEach((p) => add(keyOf(p.title)));

  // Conta sem produtos ainda: os mais procurados em geral.
  if (!out.length) ['fone de ouvido', 'air fryer', 'maquiagem', 'organizador', 'tênis', 'garrafa térmica', 'skincare', 'luminária'].forEach(add);

  return out.slice(0, max);
}
