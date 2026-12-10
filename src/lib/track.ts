/**
 * Contagem de cliques e visitas: o que conta e o que não conta.
 * Robôs (Google, prévias de link do WhatsApp e redes) e pré-carregamento do navegador ficam de fora.
 */

const BOT =
  /bot|crawl|spider|slurp|facebookexternalhit|whatsapp|telegram|discord|preview|embedly|quora|pinterest|vkshare|w3c_validator|lighthouse|headless|python|curl|wget|httpclient|axios|node-fetch/i;

export function isCountable(headers: Headers): boolean {
  const ua = headers.get('user-agent') ?? '';
  if (!ua || BOT.test(ua)) return false;
  const purpose = `${headers.get('purpose') ?? ''} ${headers.get('sec-purpose') ?? ''} ${headers.get('x-moz') ?? ''}`.toLowerCase();
  if (purpose.includes('prefetch') || purpose.includes('prerender')) return false;
  return true;
}

/** Onde o clique aconteceu: vitrine da loja, página do produto, destaque, link mandado no WhatsApp (atendente e disparos) ou post no grupo de achadinhos. */
export const CLICK_SOURCES = ['vitrine', 'produto', 'destaque', 'whatsapp', 'grupo'] as const;
export type ClickSource = (typeof CLICK_SOURCES)[number];

/** Link curto com a loja e o lugar do clique (para contar por loja). */
export function clickHref(productId: string, storeSlug: string, source: ClickSource): string {
  return `/r/${productId}?l=${encodeURIComponent(storeSlug)}&o=${source}`;
}
