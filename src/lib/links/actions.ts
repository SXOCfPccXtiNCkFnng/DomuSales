'use server';

import { currentAccount } from '@/lib/auth/session';
import { detectChannel, type Channel } from '@/lib/channels';
import { supabaseAdmin } from '@/lib/supabase';
import { fetchOfferById, generateShortLink, isShopeeHost, parseShopeeIds, ShopeeApiError } from '@/lib/shopee/affiliate';
import { loadShopeeCreds, platformShopeeCreds } from '@/lib/shopee/creds';
import { fetchPage } from './fetch-page';
import { isBlockedPage, readProduct, type PageProduct } from './metadata';
import { readMercadoLivre, readMlPage } from './mercadolivre';
import { isAmazonCaptcha, nameFromSlug, readAmazon } from './amazon';

export type LinkInfo = {
  channel: Channel;
  /** Link para salvar (na Shopee conectada, já é o link de afiliado da pessoa). */
  url: string;
  title?: string;
  price?: number;
  oldPrice?: number;
  image?: string;
  commissionPct?: number;
  /** Id do produto no programa (Shopee: "shopId:itemId"). */
  externalId?: string;
  /** Como os dados vieram: api (Shopee conectada) ou pagina (dados públicos da página). */
  via: 'api' | 'pagina' | 'nada';
};

export type LinkResult = { ok: true; info: LinkInfo; note?: string } | { ok: false; error: string };

// Limite simples por pessoa (memória do servidor): 200 links por hora (a colagem de vários links usa muitos).
const hits = new Map<string, number[]>();
function allowed(key: string) {
  const now = Date.now();
  const list = (hits.get(key) ?? []).filter((t) => now - t < 3600_000);
  if (list.length >= 200) return false;
  list.push(now);
  hits.set(key, list);
  return true;
}

// O mesmo link colado de novo em seguida não busca outra vez (10 min).
const cache = new Map<string, { at: number; result: LinkResult }>();

/**
 * Lê um link colado e devolve nome, preço e foto do produto para preencher o formulário.
 * Shopee com a conta conectada: pela API (e o link vira o de afiliado da pessoa).
 * Os outros programas: pelos dados públicos da página (JSON-LD, Open Graph).
 */
export async function resolveLinkAction(raw: string): Promise<LinkResult> {
  const input = String(raw ?? '').trim();
  if (input.length > 2000) return { ok: false, error: 'Link muito longo.' };
  const channel = detectChannel(input);
  if (!channel) return { ok: false, error: 'Cole o link completo do produto, começando com https://' };

  const db = supabaseAdmin();
  const account = db ? await currentAccount() : null;
  if (db && !account) return { ok: false, error: 'Sua sessão terminou. Entre de novo.' };
  const who = account?.id ?? 'demo';
  const key = `${who}|${input}`;
  const hit = cache.get(key);
  if (hit && Date.now() - hit.at < 600_000) return hit.result;
  if (!allowed(who)) return { ok: false, error: 'Muitos links em pouco tempo. Espere alguns minutos ou preencha à mão.' };

  const result = await resolve(input, channel, account?.id ?? null);
  if (result.ok) cache.set(key, { at: Date.now(), result });
  if (cache.size > 500) cache.delete(cache.keys().next().value as string);
  return result;
}

async function resolve(input: string, channel: Channel, accountId: string | null): Promise<LinkResult> {
  const host = new URL(input).hostname.toLowerCase();

  if (channel === 'SHOPEE' || isShopeeHost(host)) {
    const creds = accountId ? await loadShopeeCreds(accountId) : null;
    if (creds) {
      try {
        // Link encurtado (s.shopee.com.br, shope.ee): descobre o endereço do produto.
        let full = input;
        if (!parseShopeeIds(full)) {
          const page = await fetchPage(input, { body: false });
          if (page) full = page.url;
        }
        const ids = parseShopeeIds(full);
        const offer = ids ? await fetchOfferById(creds, ids.shopId, ids.itemId) : null;
        if (offer) {
          return {
            ok: true,
            info: {
              channel: 'SHOPEE',
              url: offer.offerLink,
              title: offer.title,
              price: offer.price,
              oldPrice: offer.oldPrice,
              image: offer.image || undefined,
              commissionPct: offer.commissionPct || undefined,
              externalId: `${offer.shopId}:${offer.itemId}`,
              via: 'api',
            },
          };
        }
        // Não achou o produto na API: pelo menos troca pelo link de afiliado.
        const short = await generateShortLink(creds, full).catch(() => null);
        return {
          ok: true,
          info: { channel: 'SHOPEE', url: short ?? input, externalId: ids ? `${ids.shopId}:${ids.itemId}` : undefined, via: 'nada' },
          note: 'A Shopee não mostrou esse produto na API. O link já é o seu de afiliado; preencha nome e preço.',
        };
      } catch (e) {
        const msg = e instanceof ShopeeApiError ? e.message : 'A Shopee não respondeu agora.';
        return { ok: true, info: { channel: 'SHOPEE', url: input, via: 'nada' }, note: `${msg} Preencha nome e preço à mão.` };
      }
    }
    // Ainda não conectou: lê nome, preço e foto com a chave da Domu (só leitura) e mantém o link
    // que a pessoa colou. Quando ela conectar, a Domu troca pelo link de afiliado dela.
    const platform = platformShopeeCreds();
    if (platform) {
      try {
        let full = input;
        if (!parseShopeeIds(full)) {
          const page = await fetchPage(input, { body: false });
          if (page) full = page.url;
        }
        const ids = parseShopeeIds(full);
        const offer = ids ? await fetchOfferById(platform, ids.shopId, ids.itemId) : null;
        if (offer) {
          return {
            ok: true,
            info: {
              channel: 'SHOPEE',
              url: input,
              title: offer.title,
              price: offer.price,
              oldPrice: offer.oldPrice,
              image: offer.image || undefined,
              commissionPct: offer.commissionPct || undefined,
              externalId: `${offer.shopId}:${offer.itemId}`,
              via: 'api',
            },
            note: 'Conecte a sua conta Shopee em Programas para este link virar o seu link de afiliado (a troca é automática).',
          };
        }
      } catch {
        // Sem dados da API: segue como link simples.
      }
    }
    return {
      ok: true,
      info: { channel: 'SHOPEE', url: input, via: 'nada' },
      note: 'Conecte a Shopee em Programas para o nome, o preço e a foto virem sozinhos.',
    };
  }

  // Mercado Livre: pela API oficial (com o app da Domu configurado). O link meli.la é
  // seguido só para descobrir o id do produto.
  if (channel === 'MERCADO_LIVRE') {
    let ml = await readMercadoLivre(input);
    if (!ml) {
      // Sem o app do ML (ou se a API falhar): abre o link e lê a página (nome, preço e foto nas tags).
      const page = await fetchPage(input);
      if (page) ml = (await readMercadoLivre(page.url)) ?? (page.html && page.status < 400 ? readMlPage(page.html, page.url) : null);
    }
    if (ml?.title) return { ok: true, info: { channel, url: input, ...ml, via: 'pagina' } };
    return { ok: true, info: { channel, url: input, via: 'nada' }, note: 'O Mercado Livre não deixa ler o produto por aqui. Preencha nome e preço à mão.' };
  }

  // Amazon: leitura própria da página. Se ela bloquear o robô, o nome sai do endereço do produto
  // (o link curto, link.amazon / amzn.to, é seguido até a página do produto).
  if (channel === 'AMAZON') {
    const page = await fetchPage(input);
    const finalUrl = page?.url ?? input;
    let data: PageProduct = {};
    if (page?.html && !isAmazonCaptcha(page.status, page.html)) data = readAmazon(page.html);
    if (!data.title) {
      const name = nameFromSlug(finalUrl) ?? nameFromSlug(input);
      if (name) data.title = name;
    }
    const full = Boolean(data.title && data.price !== undefined && data.image);
    return {
      ok: true,
      info: { channel, url: input, ...data, via: data.title || data.image ? 'pagina' : 'nada' },
      note: full
        ? undefined
        : data.title
          ? 'A Amazon não mostrou tudo por aqui. Confira o nome e preencha o que faltar (preço e foto).'
          : 'A Amazon não deixa ler esse produto por aqui. Preencha nome e preço à mão.',
    };
  }

  const page = await fetchPage(input);
  let data: PageProduct = {};
  if (page?.html) {
    const read = readProduct(page.html, page.url);
    if (!isBlockedPage(page.status, page.url, page.html, read)) data = read;
  }
  const got = Boolean(data.title || data.price !== undefined || data.image);
  // Guarda o link que a pessoa colou (é o que tem o rastreio dela), não o da página final.
  return {
    ok: true,
    info: { channel, url: input, ...data, via: got ? 'pagina' : 'nada' },
    note: !got
      ? 'Essa loja não deixa ler os dados da página. Preencha nome e preço à mão.'
      : data.price === undefined
        ? 'O preço não veio da página. Confira e preencha.'
        : undefined,
  };
}
