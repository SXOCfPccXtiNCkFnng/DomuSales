import 'server-only';
import { createHash } from 'node:crypto';

/**
 * Shopee Affiliate Open API (GraphQL, Brasil).
 * Cada pessoa usa o App ID + Secret dela: os offerLink já saem com o rastreio dela,
 * então a comissão cai na conta dela no programa.
 *
 * Campos conferidos na documentação pública da Open API (productOfferV2, generateShortLink,
 * conversionReport). Ainda não testados com uma conta real: na primeira conexão, olhe a aba
 * "Saúde do sistema" do /interno e a tela Programas.
 */

const API_URL = 'https://open-api.affiliate.shopee.com.br/graphql';

/** Marca as vendas que vieram da Domu Sales no relatório da Shopee (subId). */
export const SUB_ID = 'domusales';

export type ShopeeCreds = { appId: string; secret: string };

export type ShopeeOffer = {
  itemId: string;
  shopId: string;
  title: string;
  price: number;
  oldPrice?: number;
  image: string;
  /** Link com tracking do afiliado: comissão vai para a conta conectada. */
  offerLink: string;
  productLink: string;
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

/** Texto seguro dentro de uma string GraphQL. */
const gqlString = (v: string) => JSON.stringify(v);
const digits = (v: string) => (/^\d{1,20}$/.test(v) ? v : null);

/** Confere se as chaves funcionam (consulta mínima). */
export async function testShopeeConnection(creds: ShopeeCreds) {
  await graphql<{ productOfferV2: { pageInfo: { page: number } } }>(
    creds,
    `
      {
        productOfferV2(listType: 2, sortType: 2, page: 1, limit: 1) {
          pageInfo {
            page
          }
        }
      }
    `,
  );
}

function num(v: unknown): number {
  const n = typeof v === 'number' ? v : parseFloat(String(v ?? '').replace(',', '.'));
  return Number.isFinite(n) ? n : 0;
}

type OfferNode = {
  itemId?: string | number;
  shopId?: string | number;
  productName?: string;
  offerLink?: string;
  productLink?: string;
  imageUrl?: string;
  priceMin?: string | number;
  priceMax?: string | number;
  priceDiscountRate?: number;
  commissionRate?: string;
  sales?: number;
  shopName?: string;
};

const OFFER_FIELDS = 'itemId shopId productName offerLink productLink imageUrl priceMin priceMax priceDiscountRate commissionRate sales shopName';

function toOffer(n: OfferNode): ShopeeOffer | null {
  const price = num(n.priceMin);
  const max = num(n.priceMax);
  const rate = num(n.commissionRate);
  const offerLink = String(n.offerLink ?? '').trim();
  if (!offerLink || !n.productName || price <= 0) return null;
  const offer: ShopeeOffer = {
    itemId: String(n.itemId ?? ''),
    shopId: String(n.shopId ?? ''),
    title: String(n.productName).slice(0, 200),
    price,
    image: String(n.imageUrl ?? ''),
    offerLink,
    productLink: String(n.productLink ?? ''),
    // A API manda a taxa como fração (0.08 = 8%).
    commissionPct: rate > 0 && rate <= 1 ? Math.round(rate * 1000) / 10 : rate,
    sales: Math.max(0, Math.floor(num(n.sales))),
    shopName: String(n.shopName ?? 'Shopee'),
  };
  if (max > price && (n.priceDiscountRate ?? 0) > 0) offer.oldPrice = max;
  return offer;
}

export type OfferSort = 'vendidos' | 'comissao' | 'menor-preco' | 'maior-preco' | 'relevancia';
const SORT_TYPE: Record<OfferSort, number> = { relevancia: 1, vendidos: 2, 'maior-preco': 3, 'menor-preco': 4, comissao: 5 };

/**
 * Produtos para a vitrine "Em alta". Sem palavra: os de melhor desempenho (listType 2).
 * Com palavra: busca na Shopee inteira.
 */
export async function fetchOffers(creds: ShopeeCreds, opts: { keyword?: string; sort?: OfferSort; page?: number; limit?: number } = {}): Promise<ShopeeOffer[]> {
  const limit = Math.min(Math.max(opts.limit ?? 24, 1), 50);
  const page = Math.min(Math.max(opts.page ?? 1, 1), 50);
  const keyword = (opts.keyword ?? '').trim().slice(0, 80);
  const sortType = SORT_TYPE[opts.sort ?? (keyword ? 'relevancia' : 'vendidos')];
  const args = keyword ? `keyword: ${gqlString(keyword)}, sortType: ${sortType}` : `listType: 2, sortType: ${sortType}`;
  const data = await graphql<{ productOfferV2: { nodes: OfferNode[] } }>(creds, `{ productOfferV2(${args}, page: ${page}, limit: ${limit}) { nodes { ${OFFER_FIELDS} } } }`);
  return (data.productOfferV2?.nodes ?? []).map(toOffer).filter((o): o is ShopeeOffer => o !== null);
}

/**
 * Uma página da lista. list 'top': os de melhor desempenho (listType 2, lista curta, o "Em alta").
 * list 'all': todos os produtos com oferta (listType 0, igual ao "Todos" do portal), página a página.
 * Com palavra, busca na Shopee inteira nos dois casos. hasNext vem do pageInfo; se a Shopee não
 * aceitar o campo, a consulta é refeita sem ele e hasNext = página cheia.
 */
export async function fetchOfferPage(
  creds: ShopeeCreds,
  opts: { keyword?: string; sort?: OfferSort; page?: number; limit?: number; list?: 'top' | 'all' } = {},
): Promise<{ offers: ShopeeOffer[]; hasNext: boolean }> {
  const limit = Math.min(Math.max(opts.limit ?? 30, 1), 50);
  const page = Math.min(Math.max(opts.page ?? 1, 1), 500);
  const keyword = (opts.keyword ?? '').trim().slice(0, 80);
  const sortType = SORT_TYPE[opts.sort ?? (keyword ? 'relevancia' : 'vendidos')];
  const list = keyword ? `keyword: ${gqlString(keyword)}, ` : opts.list === 'all' ? 'listType: 0, ' : 'listType: 2, ';
  const run = async (args: string, withInfo: boolean) => {
    const info = withInfo ? ' pageInfo { page limit hasNextPage }' : '';
    const data = await graphql<{ productOfferV2: { nodes: OfferNode[]; pageInfo?: { hasNextPage?: boolean } } }>(
      creds,
      `{ productOfferV2(${args}sortType: ${sortType}, page: ${page}, limit: ${limit}) { nodes { ${OFFER_FIELDS} }${info} } }`,
    );
    const nodes = data.productOfferV2?.nodes ?? [];
    const hasNext = typeof data.productOfferV2?.pageInfo?.hasNextPage === 'boolean' ? data.productOfferV2.pageInfo.hasNextPage : nodes.length >= limit;
    return { offers: nodes.map(toOffer).filter((o): o is ShopeeOffer => o !== null), hasNext };
  };
  let r: { offers: ShopeeOffer[]; hasNext: boolean };
  try {
    r = await run(list, true);
  } catch (e) {
    if (e instanceof ShopeeApiError && e.code === 10030) throw e; // limite de consultas
    r = await run(list, false);
  }
  // "Todos" sem palavra vazio: tenta sem listType (a Shopee usa o padrão dela).
  if (opts.list === 'all' && !keyword && page === 1 && !r.offers.length) r = await run('', false);
  return r;
}

/** @deprecated use fetchOffers */
export const fetchTopOffers = (creds: ShopeeCreds, limit = 24) => fetchOffers(creds, { limit });

/** Um produto pelo id da loja e do item (link colado, atualização de preço). */
export async function fetchOfferById(creds: ShopeeCreds, shopId: string, itemId: string): Promise<ShopeeOffer | null> {
  const s = digits(shopId);
  const i = digits(itemId);
  if (!s || !i) return null;
  const data = await graphql<{ productOfferV2: { nodes: OfferNode[] } }>(creds, `{ productOfferV2(shopId: ${s}, itemId: ${i}, page: 1, limit: 1) { nodes { ${OFFER_FIELDS} } } }`);
  const node = data.productOfferV2?.nodes?.[0];
  return node ? toOffer(node) : null;
}

/** Transforma qualquer link da Shopee no link de afiliado da pessoa. */
export async function generateShortLink(creds: ShopeeCreds, originUrl: string): Promise<string | null> {
  const data = await graphql<{ generateShortLink: { shortLink: string } }>(
    creds,
    `mutation { generateShortLink(input: { originUrl: ${gqlString(originUrl)}, subIds: [${gqlString(SUB_ID)}] }) { shortLink } }`,
  );
  return data.generateShortLink?.shortLink || null;
}

export type ShopeeConversionItem = {
  conversionId: string;
  orderId: string;
  orderStatus: string;
  purchaseTime: number;
  itemId: string;
  shopId: string;
  modelId: string;
  itemName: string;
  amount: number;
  commission: number;
  qty: number;
};

type ConvNode = {
  purchaseTime?: number;
  conversionId?: string | number;
  orders?: {
    orderId?: string;
    orderStatus?: string;
    items?: {
      shopId?: string | number;
      itemId?: string | number;
      modelId?: string | number;
      itemName?: string;
      itemPrice?: string;
      actualAmount?: string;
      qty?: number;
      itemTotalCommission?: string;
    }[];
  }[];
};

/**
 * Vendas (conversões) num intervalo de datas, em segundos Unix. Uma linha por item de pedido.
 * A paginação usa scrollId, que vale 30 segundos e uma vez só: as páginas vêm em seguida.
 */
export async function fetchConversions(creds: ShopeeCreds, startSec: number, endSec: number, maxPages = 20): Promise<ShopeeConversionItem[]> {
  const out: ShopeeConversionItem[] = [];
  let scrollId: string | null = null;
  for (let page = 0; page < maxPages; page++) {
    const scroll: string = scrollId ? `, scrollId: ${gqlString(scrollId)}` : '';
    const data: { conversionReport: { nodes: ConvNode[]; pageInfo?: { hasNextPage?: boolean; scrollId?: string } } } = await graphql(
      creds,
      `{ conversionReport(purchaseTimeStart: ${Math.floor(startSec)}, purchaseTimeEnd: ${Math.floor(endSec)}, limit: 500${scroll}) {
        nodes { purchaseTime conversionId orders { orderId orderStatus items { shopId itemId modelId itemName itemPrice actualAmount qty itemTotalCommission } } }
        pageInfo { hasNextPage scrollId }
      } }`,
    );
    for (const n of data.conversionReport?.nodes ?? []) {
      for (const o of n.orders ?? []) {
        for (const it of o.items ?? []) {
          const qty = Math.max(1, Math.floor(num(it.qty)));
          const actual = num(it.actualAmount);
          out.push({
            conversionId: String(n.conversionId ?? ''),
            orderId: String(o.orderId ?? ''),
            orderStatus: String(o.orderStatus ?? '').toUpperCase(),
            purchaseTime: num(n.purchaseTime),
            itemId: String(it.itemId ?? ''),
            shopId: String(it.shopId ?? ''),
            modelId: String(it.modelId ?? ''),
            itemName: String(it.itemName ?? 'Produto da Shopee').slice(0, 300),
            amount: actual > 0 ? actual : num(it.itemPrice) * qty,
            commission: num(it.itemTotalCommission),
            qty,
          });
        }
      }
    }
    const info = data.conversionReport?.pageInfo;
    if (!info?.hasNextPage || !info.scrollId) break;
    scrollId = info.scrollId;
  }
  return out;
}

/** Hosts dos links da Shopee (inclui os encurtados). */
export const isShopeeHost = (host: string) => /(^|\.)shopee\.com\.br$|(^|\.)shope\.ee$|(^|\.)shp\.ee$/.test(host);

/** Tira o id da loja e do produto de um link completo da Shopee. */
export function parseShopeeIds(raw: string): { shopId: string; itemId: string } | null {
  let u: URL;
  try {
    u = new URL(raw);
  } catch {
    return null;
  }
  const path = decodeURIComponent(u.pathname);
  // nome-do-produto-i.<shopId>.<itemId>
  const a = path.match(/-i\.(\d+)\.(\d+)/);
  if (a) return { shopId: a[1], itemId: a[2] };
  // /product/<shopId>/<itemId>  ou  /<loja>/<shopId>/<itemId>
  const b = path.match(/\/(\d{3,})\/(\d{3,})\/?$/);
  if (b) return { shopId: b[1], itemId: b[2] };
  return null;
}
