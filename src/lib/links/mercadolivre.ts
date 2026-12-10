import 'server-only';
import { readProduct, type PageProduct } from './metadata';

/**
 * Mercado Livre: a página do produto bloqueia robôs e a API pública passou a exigir token
 * (dez/2026). Com um app criado em developers.mercadolivre.com.br (ML_CLIENT_ID e
 * ML_CLIENT_SECRET), pegamos um token do próprio app e lemos nome, preço e foto pela API.
 * O link de afiliado continua sendo o que a pessoa colou (meli.la), que tem o rastreio dela.
 */

const API = 'https://api.mercadolibre.com';
let token: { value: string; until: number } | null = null;

export const mlConfigured = () => Boolean(process.env.ML_CLIENT_ID?.trim() && process.env.ML_CLIENT_SECRET?.trim());

async function appToken(): Promise<string | null> {
  if (!mlConfigured()) return null;
  if (token && token.until > Date.now()) return token.value;
  const res = await fetch(`${API}/oauth/token`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/x-www-form-urlencoded', Accept: 'application/json' },
    body: new URLSearchParams({ grant_type: 'client_credentials', client_id: process.env.ML_CLIENT_ID!.trim(), client_secret: process.env.ML_CLIENT_SECRET!.trim() }),
    signal: AbortSignal.timeout(8_000),
    cache: 'no-store',
  }).catch(() => null);
  if (!res?.ok) return null;
  const j = (await res.json().catch(() => null)) as { access_token?: string; expires_in?: number } | null;
  if (!j?.access_token) return null;
  token = { value: j.access_token, until: Date.now() + Math.max(60, (j.expires_in ?? 21600) - 300) * 1000 };
  return token.value;
}

async function get(path: string, t: string) {
  const res = await fetch(`${API}${path}`, { headers: { Authorization: `Bearer ${t}` }, signal: AbortSignal.timeout(8_000), cache: 'no-store' }).catch(() => null);
  return res?.ok ? ((await res.json().catch(() => null)) as Record<string, unknown> | null) : null;
}

const https = (u: unknown) => (typeof u === 'string' && u ? u.replace(/^http:/, 'https:') : undefined);

/** Tira o id do anúncio (MLB-123) ou do produto de catálogo (/p/MLB123) de qualquer texto/URL. */
export function parseMlIds(text: string): { item?: string; product?: string } {
  const t = decodeURIComponent(text);
  const product = t.match(/\/p\/(MLB\d{5,})/i)?.[1]?.toUpperCase();
  const item = t.match(/(?:item_id[=:]|[/-])(MLB)-?(\d{6,})/i);
  return { product, item: item ? `MLB${item[2]}` : undefined };
}

export async function readMercadoLivre(text: string): Promise<PageProduct | null> {
  const t = await appToken();
  if (!t) return null;
  const ids = parseMlIds(text);
  if (ids.item) {
    const it = await get(`/items/${ids.item}`, t);
    if (it?.title) {
      const pics = it.pictures as { secure_url?: string; url?: string }[] | undefined;
      const price = Number(it.price);
      const original = Number(it.original_price);
      return {
        title: String(it.title).slice(0, 200),
        price: price > 0 ? price : undefined,
        oldPrice: original > price ? original : undefined,
        image: https(pics?.[0]?.secure_url ?? pics?.[0]?.url ?? it.thumbnail),
      };
    }
  }
  if (ids.product) {
    const p = await get(`/products/${ids.product}`, t);
    if (p?.name) {
      const pics = p.pictures as { url?: string }[] | undefined;
      const box = p.buy_box_winner as { price?: number; original_price?: number } | null | undefined;
      const price = Number(box?.price);
      const original = Number(box?.original_price);
      return {
        title: String(p.name).slice(0, 200),
        price: price > 0 ? price : undefined,
        oldPrice: original > price ? original : undefined,
        image: https(pics?.[0]?.url),
      };
    }
  }
  return null;
}

/**
 * Sem o app do ML: lê a página aberta pelo link. O meli.la do afiliado abre a página "social" da pessoa
 * com o produto em destaque, e as tags de compartilhamento trazem tudo:
 * og:title "Kit 3 Bermuda Masculina ... - R$ 62,99" e og:image com a foto (testado em dez/2026).
 * A página do anúncio comum também traz og:title e og:image.
 */
export function readMlPage(html: string, url: string): PageProduct | null {
  const read = readProduct(html, url);
  // O título completo (o readProduct corta em 200 caracteres e o preço fica no fim).
  const og = html
    .match(/<meta[^>]+property=["']og:title["'][^>]+content=["']([^"']+)/i)?.[1]
    ?.replace(/&amp;/g, '&')
    .replace(/&quot;/g, '"')
    .trim();
  let title = og || read.title?.trim();
  if (!title || /perfil social|^mercado (livre|libre)$/i.test(title)) return null;
  let price = read.price;
  // "Nome do produto - R$ 1.234,56": o preço vem no fim do título.
  const m = title.match(/^(.*?)\s+[-–]\s+R\$\s*([\d.]+(?:,\d{1,2})?)\s*$/);
  if (m) {
    title = m[1].trim();
    const n = Number(m[2].replace(/\./g, '').replace(',', '.'));
    if (price === undefined && n > 0) price = n;
  }
  if (/^(olha o que eu encontrei|mercado livre)/i.test(title)) return null;
  return { title: title.replace(/\s*[-–]\s*$/, '').slice(0, 200), price, image: read.image };
}
