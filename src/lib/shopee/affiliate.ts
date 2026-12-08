import 'server-only';
import { createHash } from 'node:crypto';

/**
 * Shopee Affiliate Open API (GraphQL, Brasil).
 * Cada pessoa usa o App ID + Secret dela: os offerLink já saem com o rastreio dela,
 * então a comissão cai na conta dela no programa.
 */

const API_URL = 'https://open-api.affiliate.shopee.com.br/graphql';

export type ShopeeCreds = { appId: string; secret: string };

export type ShopeeOffer = {
  itemId: string;
  title: string;
  price: number;
  oldPrice?: number;
  image: string;
  /** Link com tracking do afiliado — comissão vai para a conta conectada. */
  offerLink: string;
  commissionPct: number;
  sales: number;
  shopName: string;
};

export class ShopeeApiError extends Error {
  constructor(
    message: string,
    public code?: number,
  ) {
    super(message);
  }
}

function sign(appId: string, secret: string, timestamp: number, payload: string) {
  return createHash('sha256').update(`${appId}${timestamp}${payload}${secret}`).digest('hex');
}

async function graphql<T>(creds: ShopeeCreds, query: string): Promise<T> {
  const body = JSON.stringify({ query });
  const timestamp = Math.floor(Date.now() / 1000);
  const signature = sign(creds.appId, creds.secret, timestamp, body);
  const res = await fetch(API_URL, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `SHA256 Credential=${creds.appId}, Timestamp=${timestamp}, Signature=${signature}`,
    },
    body,
    cache: 'no-store',
    signal: AbortSignal.timeout(25_000),
  });
  const json = (await res.json().catch(() => null)) as {
    data?: T;
    errors?: { message?: string; extensions?: { code?: number; message?: string } }[];
  } | null;
  if (!res.ok) throw new ShopeeApiError(`Shopee respondeu ${res.status}`);
  const err = json?.errors?.[0];
  if (err) {
    const code = err.extensions?.code;
    const msg =
      code === 10020
        ? 'App ID ou Secret inválidos. Confira as chaves no portal da Shopee.'
        : code === 10035
          ? 'Essa conta ainda não tem acesso à API. Peça a ativação no portal de afiliados.'
          : code === 10030
            ? 'Muitas consultas agora. Espere um minuto e tente de novo.'
            : err.extensions?.message || err.message || 'A Shopee recusou a consulta.';
    throw new ShopeeApiError(msg, code);
  }
  if (!json?.data) throw new ShopeeApiError('Resposta vazia da Shopee.');
  return json.data;
}

/** Confere se as chaves funcionam (consulta mínima). */
export async function testShopeeConnection(creds: ShopeeCreds) {
  await graphql<{ productOfferV2: { pageInfo: { page: number } } }>(
    creds,
    `{ productOfferV2(listType: 2, sortType: 2, page: 1, limit: 1) { pageInfo { page } } }`,
  );
}

function num(v: unknown): number {
  const n = typeof v === 'number' ? v : parseFloat(String(v ?? '').replace(',', '.'));
  return Number.isFinite(n) ? n : 0;
}

/**
 * Produtos em alta / top performance, com offerLink já rastreado na conta do afiliado.
 * listType 2 = top performance; sortType 2 = mais vendidos.
 */
export async function fetchTopOffers(creds: ShopeeCreds, limit = 24): Promise<ShopeeOffer[]> {
  const data = await graphql<{
    productOfferV2: {
      nodes: {
        itemId?: string | number;
        productName?: string;
        offerLink?: string;
        imageUrl?: string;
        priceMin?: string | number;
        priceMax?: string | number;
        priceDiscountRate?: number;
        commissionRate?: string;
        sales?: number;
        shopName?: string;
      }[];
    };
  }>(
    creds,
    `{ productOfferV2(listType: 2, sortType: 2, page: 1, limit: ${Math.min(Math.max(limit, 1), 50)}) {
      nodes {
        itemId productName offerLink imageUrl priceMin priceMax priceDiscountRate
        commissionRate sales shopName
      }
    } }`,
  );

  const offers: ShopeeOffer[] = [];
  for (const n of data.productOfferV2?.nodes ?? []) {
    const price = num(n.priceMin);
    const max = num(n.priceMax);
    const rate = num(n.commissionRate);
    const offerLink = String(n.offerLink ?? '').trim();
    if (!offerLink || !n.productName || price <= 0) continue;
    const offer: ShopeeOffer = {
      itemId: String(n.itemId ?? ''),
      title: String(n.productName).slice(0, 200),
      price,
      image: String(n.imageUrl ?? ''),
      offerLink,
      commissionPct: rate > 0 && rate <= 1 ? Math.round(rate * 1000) / 10 : rate,
      sales: Math.max(0, Math.floor(num(n.sales))),
      shopName: String(n.shopName ?? 'Shopee'),
    };
    if (max > price && (n.priceDiscountRate ?? 0) > 0) offer.oldPrice = max;
    offers.push(offer);
  }
  return offers;
}
