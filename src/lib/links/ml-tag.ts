/**
 * Link de afiliado do Mercado Livre montado pela Domu (teste do Alan em dez/2026: o clique contou).
 * O link que o ML gera (meli.la → /social/<usuario>?matt_word=<etiqueta>&matt_tool=<número>&ref=...)
 * traz a etiqueta em uso (matt_word) e o número fixo da conta (matt_tool). Guardamos os dois em
 * affiliate_accounts.affiliate_tag como "etiqueta:número" e colocamos nos links de produto do ML
 * que vierem sem eles. Links já gerados pelo ML (meli.la, /social/) ficam como estão.
 */

const WORD_RE = /^[a-z0-9_.-]{2,60}$/i;
const TOOL_RE = /^\d{3,15}$/;

export type MlTag = { word: string; tool: string };

export function parseMlTag(stored: string | null | undefined): MlTag | null {
  const [word, tool] = String(stored ?? '').split(':');
  return word && tool && WORD_RE.test(word) && TOOL_RE.test(tool) ? { word, tool } : null;
}

export const isMlHost = (host: string) => /(^|\.)mercadolivre\.com\.br$/i.test(host) || /(^|\.)mercadolibre\.com$/i.test(host);
export const isMlShortHost = (host: string) => /^(www\.)?meli\.la$/i.test(host);

/** "etiqueta:número" tirado de um link do ML com matt_word e matt_tool, ou null. */
export function mlTagFromUrl(url: string): string | null {
  try {
    const u = new URL(url);
    if (!isMlHost(u.hostname)) return null;
    const word = u.searchParams.get('matt_word') ?? '';
    const tool = u.searchParams.get('matt_tool') ?? '';
    return WORD_RE.test(word) && TOOL_RE.test(tool) ? `${word}:${tool}` : null;
  } catch {
    return null;
  }
}

export function withMlTag(url: string | null, stored: string | null | undefined): string | null {
  const tag = parseMlTag(stored);
  if (!url || !tag) return url;
  try {
    const u = new URL(url);
    if (!isMlHost(u.hostname)) return url;
    if (u.pathname.startsWith('/social/') || u.searchParams.get('matt_word')) return url;
    u.searchParams.set('matt_word', tag.word);
    u.searchParams.set('matt_tool', tag.tool);
    return u.toString();
  } catch {
    return url;
  }
}

/** Troca a etiqueta que a Domu colocou antes (etiqueta antiga) pela nova. */
export function retagMl(url: string | null, oldStored: string | null | undefined, newStored: string | null | undefined): string | null {
  if (!url) return url;
  const old = parseMlTag(oldStored);
  let clean = url;
  if (old) {
    try {
      const u = new URL(url);
      if (isMlHost(u.hostname) && u.searchParams.get('matt_word') === old.word && u.searchParams.get('matt_tool') === old.tool) {
        u.searchParams.delete('matt_word');
        u.searchParams.delete('matt_tool');
        clean = u.toString();
      }
    } catch {
      return url;
    }
  }
  return withMlTag(clean, newStored);
}
