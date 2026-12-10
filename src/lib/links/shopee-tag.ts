/**
 * Link de afiliado da Shopee montado pela Domu com o ID de afiliado da própria pessoa (decisão do
 * Alan, dez/2026, antes do resultado do teste do Sub_id `domuteste`: conferir no Relatório de cliques).
 * O link curto que a Shopee gera (s.shopee.com.br/...) leva ao produto com utm_source=an_<ID> e
 * mmp_pid=an_<ID>. Guardamos só o número em affiliate_accounts.affiliate_tag (canal SHOPEE) e
 * colocamos esses parâmetros nos links comuns de produto da Shopee. Link curto fica como está.
 * Com a API da pessoa conectada, relink.ts troca tudo pelos links curtos oficiais dela.
 */

const ID_RE = /^\d{5,20}$/;

export const isShopeeHost = (host: string) => /(^|\.)shopee\.com\.br$/i.test(host);
export const isShopeeShortHost = (host: string) => /^(s\.shopee\.com\.br|shp\.ee|shope\.ee)$/i.test(host);

/** "an_123" ou "123" digitado pela pessoa → "123". */
export function parseShopeeId(text: string | null | undefined): string | null {
  const t = String(text ?? '')
    .trim()
    .replace(/^an_/i, '');
  return ID_RE.test(t) ? t : null;
}

/** ID de afiliado tirado de um link da Shopee (utm_source ou mmp_pid = an_<ID>), ou null. */
export function shopeeIdFromUrl(url: string): string | null {
  try {
    const u = new URL(url);
    if (!isShopeeHost(u.hostname)) return null;
    for (const k of ['utm_source', 'mmp_pid']) {
      const v = u.searchParams.get(k) ?? '';
      if (/^an_\d+$/i.test(v)) return parseShopeeId(v);
    }
    return null;
  } catch {
    return null;
  }
}

/** Página de produto da Shopee (/product/loja/item ou nome-i.loja.item). */
const isProductPath = (path: string) => /^\/product\/\d+\/\d+/.test(path) || /-i\.\d+\.\d+/.test(path);

export function withShopeeId(url: string | null, stored: string | null | undefined): string | null {
  const id = parseShopeeId(stored);
  if (!url || !id) return url;
  try {
    const u = new URL(url);
    if (!isShopeeHost(u.hostname) || isShopeeShortHost(u.hostname) || !isProductPath(u.pathname)) return url;
    if (/^an_/i.test(u.searchParams.get('utm_source') ?? '')) return url;
    u.searchParams.set('utm_source', `an_${id}`);
    u.searchParams.set('mmp_pid', `an_${id}`);
    u.searchParams.set('utm_medium', 'affiliates');
    u.searchParams.set('utm_campaign', 'domusales');
    u.searchParams.set('utm_content', '----');
    return u.toString();
  } catch {
    return url;
  }
}

/** Troca o ID que a Domu colocou antes (ID antigo) pelo novo. */
export function retagShopee(url: string | null, oldStored: string | null | undefined, newStored: string | null | undefined): string | null {
  if (!url) return url;
  const old = parseShopeeId(oldStored);
  let clean = url;
  if (old) {
    try {
      const u = new URL(url);
      if (isShopeeHost(u.hostname) && u.searchParams.get('utm_source') === `an_${old}` && u.searchParams.get('utm_campaign') === 'domusales') {
        for (const k of ['utm_source', 'mmp_pid', 'utm_medium', 'utm_campaign', 'utm_content']) u.searchParams.delete(k);
        clean = u.toString();
      }
    } catch {
      return url;
    }
  }
  return withShopeeId(clean, newStored);
}
