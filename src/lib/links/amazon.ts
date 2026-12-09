import 'server-only';
import { toPrice, type PageProduct } from './metadata';

/**
 * Leitura da página de produto da Amazon (ela não publica JSON-LD nem Open Graph de produto).
 * Quando a Amazon bloqueia o robô (captcha), o nome sai do próprio endereço do produto
 * ("/Echo-Dot-4a-geracao/dp/B09B8QFYZ2" → "Echo Dot 4a geracao").
 */

const ENT: Record<string, string> = { amp: '&', lt: '<', gt: '>', quot: '"', apos: "'", nbsp: ' ' };
const clean = (s: string) =>
  s
    .replace(/&#(\d+);/g, (_, n) => String.fromCodePoint(Number(n)))
    .replace(/&([a-z]+);/gi, (m, n) => ENT[n.toLowerCase()] ?? m)
    .replace(/\s+/g, ' ')
    .trim();

export const isAmazonProductHost = (host: string) => /(^|\.)amazon\.com(\.br)?$/i.test(host);

/** Código do produto (ASIN) no endereço: /dp/XXXX, /gp/product/XXXX, /gp/aw/d/XXXX. */
export function asinOf(url: string): string | null {
  return url.match(/\/(?:dp|gp\/product|gp\/aw\/d)\/([A-Z0-9]{10})(?:[/?#]|$)/i)?.[1]?.toUpperCase() ?? null;
}

/** Nome do produto escrito no endereço, antes do /dp/. */
export function nameFromSlug(url: string): string | undefined {
  try {
    const path = decodeURIComponent(new URL(url).pathname);
    const slug = path.match(/^\/([^/]+)\/(?:dp|gp\/product)\//i)?.[1];
    if (!slug || slug.length < 4) return undefined;
    const name = slug.replace(/[-_]+/g, ' ').replace(/\s+/g, ' ').trim();
    return /[a-zà-ú]/i.test(name) ? name.slice(0, 200) : undefined;
  } catch {
    return undefined;
  }
}

export const isAmazonCaptcha = (status: number, html: string) =>
  status === 503 || /validateCaptcha|\/errors\/validateCaptcha|api-services-support@amazon/i.test(html.slice(0, 30000));

export function readAmazon(html: string): PageProduct {
  const out: PageProduct = {};

  const title = html.match(/id=["']productTitle["'][^>]*>([^<]{3,400})</i)?.[1] ?? html.match(/<title>([^<]{3,400})<\/title>/i)?.[1];
  if (title) {
    const t = clean(title)
      .replace(/^Amazon\.com\.br\s*:\s*/i, '')
      .replace(/\s*[:|]\s*Amazon\.com\.br.*$/i, '')
      .trim();
    if (t && !/^amazon(\.com\.br)?$/i.test(t)) out.title = t.slice(0, 200);
  }

  // Preço principal: o bloco corePrice (o do botão de compra); senão o priceAmount da página.
  const core = html.search(/corePrice(?:Display)?_?(?:desktop|feature)?/i);
  if (core >= 0) {
    const part = html.slice(core, core + 6000);
    const whole = part.match(/a-price-whole["'][^>]*>([\d.]+)/i)?.[1];
    const frac = part.match(/a-price-fraction["'][^>]*>(\d{1,2})/i)?.[1];
    if (whole) out.price = toPrice(`${whole.replace(/\./g, '')}.${frac ?? '00'}`);
  }
  if (out.price === undefined) out.price = toPrice(html.match(/"priceAmount"\s*:\s*([\d.]+)/)?.[1]);

  const img =
    html.match(/data-old-hires=["'](https:\/\/[^"']+)["']/i)?.[1] ?? html.match(/"hiRes"\s*:\s*"(https:\/\/[^"]+)"/)?.[1] ?? html.match(/"large"\s*:\s*"(https:\/\/[^"]+)"/)?.[1];
  if (img) out.image = img;

  if (out.price === undefined) delete out.price;
  return out;
}
