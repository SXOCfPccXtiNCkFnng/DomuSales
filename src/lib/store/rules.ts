/**
 * Regras de criação de loja. Usadas no formulário (aviso na hora) e no servidor
 * (a validação que vale de verdade).
 */

import { CHANNEL_IDS, detectChannel, type Channel } from '@/lib/channels';
import { DEFAULT_FONT, DEFAULT_HERO, isHeroStyle, isStoreFont, type HeroStyle, type StoreFont } from './look';

export const NAME_MAX = 60;
export const TAGLINE_MAX = 140;
export const SLUG_MIN = 3;
export const SLUG_MAX = 40;
export const PRODUCT_TITLE_MAX = 160;
/** Limite técnico por loja (a vitrine fica pesada acima disso). O limite da conta vem do plano (plans.ts). */
export const MAX_PRODUCTS = 200;
export const HEADLINE_MAX = 80;
export const ABOUT_MAX = 480;
export const HIGHLIGHT_TITLE_MAX = 40;
export const HIGHLIGHT_TEXT_MAX = 140;
export const HIGHLIGHTS_MAX = 3;
/** Foto enviada pela pessoa: já reduzida no navegador (até 1920 px de largura). */
export const UPLOAD_MAX_BYTES = 3 * 1024 * 1024;

export type Highlight = { title: string; text: string };

/** Cores prontas da loja (o mesmo valor vai para stores.color). */
export const STORE_COLORS = ['#0560F0', '#0B0C10', '#E0457B', '#E85D2A', '#0E9F6E', '#7A5C3E', '#0891B2', '#B91C1C'];

/**
 * Endereços que não podem virar loja: páginas do próprio site e nomes que
 * confundem o cliente (ex.: alguém criar sales.domutech.digital/suporte).
 */
export const RESERVED_SLUGS = new Set([
  'painel',
  'entrar',
  'cadastro',
  'sair',
  'r',
  'api',
  'admin',
  'app',
  'loja',
  'lojas',
  'nova',
  'conta',
  'ajuda',
  'suporte',
  'contato',
  'termos',
  'privacidade',
  'planos',
  'precos',
  'blog',
  'sobre',
  'domu',
  'domutech',
  'sales',
  'login',
  'signup',
  'checkout',
  'pagamento',
  'escolher-plano',
  'static',
  'public',
  'assets',
  'logos',
  'produtos',
  'favicon',
  'robots',
  'sitemap',
  'interno',
  'guias',
  'esqueci-senha',
  'redefinir-senha',
  'escolher-plano',
  // Lojas de exemplo (src/lib/demo.ts): continuam abrindo mesmo com o banco ligado.
  'achadinhos-da-ana',
  'beleza-e-cursos',
]);

/** "Achadinhos da Ana!" → "achadinhos-da-ana" */
export function slugify(v: string): string {
  return v
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, SLUG_MAX)
    .replace(/-+$/, '');
}

export function checkStoreName(v: string): string | null {
  const n = v.trim();
  if (!n) return 'Dê um nome para a loja.';
  if (n.length < 2) return 'Use pelo menos 2 letras.';
  if (n.length > NAME_MAX) return `Use no máximo ${NAME_MAX} caracteres.`;
  return null;
}

export function checkSlug(v: string): string | null {
  if (!v) return 'Escolha o endereço da loja.';
  if (v.length < SLUG_MIN) return `Use pelo menos ${SLUG_MIN} caracteres.`;
  if (v.length > SLUG_MAX) return `Use no máximo ${SLUG_MAX} caracteres.`;
  if (!/^[a-z0-9]+(-[a-z0-9]+)*$/.test(v)) return 'Use só letras minúsculas, números e hífen (sem acento e sem espaço).';
  if (RESERVED_SLUGS.has(v)) return 'Esse endereço é reservado. Escolha outro.';
  return null;
}

export function checkTagline(v: string): string | null {
  return v.trim().length > TAGLINE_MAX ? `Use no máximo ${TAGLINE_MAX} caracteres.` : null;
}

export const checkColor = (v: string) => (/^#[0-9a-fA-F]{6}$/.test(v) ? null : 'Escolha uma cor.');

/** Deixa só os números e coloca o 55 do Brasil quando faltar. "(11) 98765-4321" → "5511987654321" */
export function normalizeWhatsapp(v: string): string {
  const d = v.replace(/\D/g, '');
  return d.length === 10 || d.length === 11 ? `55${d}` : d;
}

export function checkWhatsapp(v: string, required: boolean): string | null {
  if (!v.trim()) return required ? 'Informe o WhatsApp que vai receber os pedidos dos seus produtos.' : null;
  return /^55[1-9][0-9][0-9]{8,9}$/.test(normalizeWhatsapp(v)) ? null : 'Use o número com DDD, por exemplo (11) 98765-4321.';
}

/** "1.234,56" ou "1234.56" → 1234.56 (null se não for um valor válido). */
export function parsePrice(v: string | number): number | null {
  if (typeof v === 'number') return Number.isFinite(v) && v > 0 && v < 1_000_000 ? Math.round(v * 100) / 100 : null;
  const s = v.trim().replace(/[^\d,.]/g, '');
  if (!s) return null;
  const n = Number(s.includes(',') ? s.replace(/\./g, '').replace(',', '.') : s);
  return Number.isFinite(n) && n > 0 && n < 1_000_000 ? Math.round(n * 100) / 100 : null;
}

/** Produto escolhido no formulário de criação. */
export type DraftProduct = {
  key: string;
  source: 'catalog' | 'link' | 'own';
  /** Produto do catálogo "em alta" (na demonstração, os de demo.ts). */
  catalogId?: string;
  channel: Channel;
  title: string;
  price: number;
  url?: string;
  image?: string;
  /** Id do produto no banco (só na edição de uma loja que já existe). */
  dbId?: string;
  /** Categoria do produto na vitrine (vira filtro quando a loja tem 2 ou mais). */
  category?: string;
  /** Id do produto no programa (Shopee: "shopId:itemId"), para ligar vendas e atualizar o preço. */
  externalId?: string;
  /** Preço "de" (riscado), quando o link traz. */
  oldPrice?: number;
  /** Comissão do programa em %, quando a API informa. */
  commissionPct?: number;
};

export const CATEGORY_MAX = 30;

export function checkDraftProduct(p: DraftProduct): string | null {
  if (!CHANNEL_IDS.includes(p.channel)) return 'Programa desconhecido.';
  const title = p.title?.trim() ?? '';
  if (title.length < 3) return 'Escreva o nome do produto.';
  if (title.length > PRODUCT_TITLE_MAX) return `Nome do produto com no máximo ${PRODUCT_TITLE_MAX} caracteres.`;
  if (parsePrice(p.price) === null) return 'Informe o preço do produto.';
  if ((p.category ?? '').trim().length > CATEGORY_MAX) return `Categoria com no máximo ${CATEGORY_MAX} caracteres.`;
  if (p.source === 'link') {
    const ch = p.url ? detectChannel(p.url) : null;
    if (!ch) return 'Cole o link completo do produto, começando com https://';
  }
  if (p.source === 'own' && p.channel !== 'ESTOQUE_PROPRIO') return 'Produto próprio inválido.';
  return null;
}

export type StoreDraft = {
  name: string;
  slug: string;
  tagline: string;
  color: string;
  /** Frase grande do topo (se vazia, o topo mostra o nome da loja). */
  headline: string;
  about: string;
  highlights: Highlight[];
  /** Imagem de fundo do topo: foto pronta (/fundos/...), foto enviada ou criada pela IA. */
  heroImage: string;
  /** Estilo do topo e fonte da loja (listas em look.ts). */
  heroStyle: HeroStyle;
  font: StoreFont;
  whatsapp: string;
  products: DraftProduct[];
  publish: boolean;
};

export type StoreField = 'name' | 'slug' | 'tagline' | 'color' | 'whatsapp' | 'products' | 'headline' | 'about' | 'highlights' | 'heroImage' | 'form';

export function checkHeadline(v: string): string | null {
  return v.trim().length > HEADLINE_MAX ? `Use no máximo ${HEADLINE_MAX} caracteres.` : null;
}
export function checkAbout(v: string): string | null {
  return v.trim().length > ABOUT_MAX ? `Use no máximo ${ABOUT_MAX} caracteres.` : null;
}
export function checkHighlights(list: Highlight[]): string | null {
  if (!Array.isArray(list) || list.length > HIGHLIGHTS_MAX) return `No máximo ${HIGHLIGHTS_MAX} destaques.`;
  for (const h of list) {
    const t = String(h?.title ?? '').trim();
    const x = String(h?.text ?? '').trim();
    if (!t && !x) continue;
    if (!t) return 'Cada destaque precisa de um título.';
    if (t.length > HIGHLIGHT_TITLE_MAX) return `Título do destaque com no máximo ${HIGHLIGHT_TITLE_MAX} caracteres.`;
    if (x.length > HIGHLIGHT_TEXT_MAX) return `Texto do destaque com no máximo ${HIGHLIGHT_TEXT_MAX} caracteres.`;
  }
  return null;
}
/** Tira destaques vazios e espaços sobrando. */
export const cleanHighlights = (list: Highlight[]) =>
  (Array.isArray(list) ? list : [])
    .map((h) => ({ title: String(h?.title ?? '').trim(), text: String(h?.text ?? '').trim() }))
    .filter((h) => h.title)
    .slice(0, HIGHLIGHTS_MAX);
export type StoreErrors = Partial<Record<StoreField, string>>;

/** Todas as regras juntas (o servidor chama esta mesma função). */
export function checkStoreDraft(d: StoreDraft): StoreErrors {
  const e: StoreErrors = {};
  const name = checkStoreName(d.name);
  if (name) e.name = name;
  const slug = checkSlug(d.slug);
  if (slug) e.slug = slug;
  const tagline = checkTagline(d.tagline);
  if (tagline) e.tagline = tagline;
  const color = checkColor(d.color);
  if (color) e.color = color;
  const headline = checkHeadline(d.headline ?? '');
  if (headline) e.headline = headline;
  const about = checkAbout(d.about ?? '');
  if (about) e.about = about;
  const hl = checkHighlights(d.highlights ?? []);
  if (hl) e.highlights = hl;
  if (!isHeroStyle(d.heroStyle ?? DEFAULT_HERO) || !isStoreFont(d.font ?? DEFAULT_FONT)) e.form = 'Estilo ou fonte inválidos. Escolha de novo.';
  const hasOwn = d.products.some((p) => p.source === 'own');
  const wa = checkWhatsapp(d.whatsapp, hasOwn);
  if (wa) e.whatsapp = wa;
  if (d.products.length > MAX_PRODUCTS) e.products = `No máximo ${MAX_PRODUCTS} produtos por loja.`;
  else if (d.publish && d.products.length === 0) e.products = 'Para colocar no ar, adicione pelo menos 1 produto.';
  else {
    const bad = d.products.map(checkDraftProduct).find(Boolean);
    if (bad) e.products = bad;
  }
  return e;
}
