import 'server-only';

/**
 * Lê nome, preço e foto de uma página de produto pelos dados que as lojas já publicam para o
 * Google e para as redes: JSON-LD (schema.org Product), Open Graph e microdados.
 * Funciona na maioria das lojas (Mercado Livre, Magalu, Hotmart, Kiwify, Natura...). Algumas
 * (Amazon, Shein, TikTok Shop) bloqueiam robôs: aí a pessoa completa à mão.
 */

export type PageProduct = { title?: string; price?: number; oldPrice?: number; image?: string };

const ENTITIES: Record<string, string> = { amp: '&', lt: '<', gt: '>', quot: '"', apos: "'", nbsp: ' ' };
const decode = (s: string) =>
  s
    .replace(/&#(\d+);/g, (_, n) => String.fromCodePoint(Number(n)))
    .replace(/&#x([0-9a-f]+);/gi, (_, n) => String.fromCodePoint(parseInt(n, 16)))
    .replace(/&([a-z]+);/gi, (m, n) => ENTITIES[n.toLowerCase()] ?? m)
    .replace(/\s+/g, ' ')
    .trim();

function meta(html: string, key: string): string | undefined {
  const re = new RegExp(`<meta[^>]+(?:property|name|itemprop)=["']${key.replace(/[.:]/g, '\\$&')}["'][^>]*>`, 'i');
  const tag = html.match(re)?.[0];
  const content = tag?.match(/content=["']([^"']*)["']/i)?.[1];
  return content ? decode(content) : undefined;
}

/** "1.299,90", "1299.90", "R$ 59,90" → número */
export function toPrice(v: unknown): number | undefined {
  if (typeof v === 'number') return Number.isFinite(v) && v > 0 ? Math.round(v * 100) / 100 : undefined;
  let s = String(v ?? '').replace(/[^\d.,]/g, '');
  if (!s) return undefined;
  if (s.includes(',') && s.includes('.')) s = s.lastIndexOf(',') > s.lastIndexOf('.') ? s.replace(/\./g, '').replace(',', '.') : s.replace(/,/g, '');
  else if (s.includes(',')) s = s.replace(',', '.');
  else if ((s.match(/\./g) ?? []).length > 1) s = s.replace(/\./g, '');
  const n = parseFloat(s);
  return Number.isFinite(n) && n > 0 && n < 10_000_000 ? Math.round(n * 100) / 100 : undefined;
}

type Json = Record<string, unknown>;

function findProduct(node: unknown, depth = 0): Json | null {
  if (!node || depth > 6) return null;
  if (Array.isArray(node)) {
    for (const n of node) {
      const p = findProduct(n, depth + 1);
      if (p) return p;
    }
    return null;
  }
  if (typeof node !== 'object') return null;
  const o = node as Json;
  const type = o['@type'];
  const types = Array.isArray(type) ? type : [type];
  if (types.some((t) => typeof t === 'string' && /^(Product|ProductGroup|IndividualProduct|Course|Book)$/i.test(t))) return o;
  return findProduct(o['@graph'], depth + 1) ?? findProduct(o.mainEntity, depth + 1);
}

function firstImage(v: unknown): string | undefined {
  if (!v) return undefined;
  if (typeof v === 'string') return v;
  if (Array.isArray(v)) return firstImage(v[0]);
  if (typeof v === 'object') return firstImage((v as Json).url ?? (v as Json).contentUrl);
  return undefined;
}

function offerPrice(v: unknown): number | undefined {
  if (!v) return undefined;
  if (Array.isArray(v)) {
    const prices = v.map(offerPrice).filter((n): n is number => n !== undefined);
    return prices.length ? Math.min(...prices) : undefined;
  }
  if (typeof v === 'object') {
    const o = v as Json;
    return toPrice(o.price ?? o.lowPrice ?? (o.priceSpecification as Json | undefined)?.price) ?? offerPrice(o.offers);
  }
  return undefined;
}

export function readProduct(html: string, baseUrl: string): PageProduct {
  const out: PageProduct = {};
  for (const m of html.matchAll(/<script[^>]+type=["']application\/ld\+json["'][^>]*>([\s\S]*?)<\/script>/gi)) {
    try {
      const p = findProduct(JSON.parse(m[1].trim()));
      if (!p) continue;
      if (!out.title && typeof p.name === 'string') out.title = decode(p.name);
      if (!out.image) out.image = firstImage(p.image);
      if (out.price === undefined) out.price = offerPrice(p.offers);
      if (out.title && out.price) break;
    } catch {
      /* JSON-LD quebrado: segue para o próximo */
    }
  }
  out.title ??= meta(html, 'og:title') ?? meta(html, 'twitter:title') ?? decode(html.match(/<title[^>]*>([^<]{3,300})<\/title>/i)?.[1] ?? '') ?? undefined;
  out.image ??= meta(html, 'og:image') ?? meta(html, 'og:image:secure_url') ?? meta(html, 'twitter:image');
  out.price ??= toPrice(meta(html, 'product:price:amount') ?? meta(html, 'og:price:amount') ?? meta(html, 'price'));
  if (!out.title) delete out.title;
  else out.title = out.title.replace(/\s*[|\-–]\s*(Mercado Livre|Magazine Luiza|Magalu|Amazon\.com\.br.*|Shopee Brasil)\s*$/i, '').slice(0, 200);
  if (out.image) {
    try {
      const u = new URL(out.image, baseUrl);
      out.image = u.protocol === 'https:' || u.protocol === 'http:' ? u.toString().replace(/^http:/, 'https:') : undefined;
    } catch {
      out.image = undefined;
    }
  }
  if (!out.image) delete out.image;
  if (out.price === undefined) delete out.price;
  return out;
}

/** Página de bloqueio (anti-robô, captcha, login), não a do produto. */
export function isBlockedPage(status: number, finalUrl: string, html: string, data: PageProduct): boolean {
  if (status >= 400) return true;
  if (/account-verification|captcha|validatecaptcha|\/challenge|\/login|signin|\/ap\/signin/i.test(finalUrl)) return true;
  const generic =
    /^(mercado (libre|livre)|amazon(\.com\.br)?|magazine luiza.*|magalu|shopee( brasil)?|shein|tiktok|access denied|just a moment.*|attention required.*|robot check|página não encontrada.*)$/i;
  if (data.price === undefined && (!data.title || generic.test(data.title.trim()))) return true;
  if (data.price === undefined && /captcha|are you a robot|não é um robô/i.test(html.slice(0, 20000))) return true;
  return false;
}
