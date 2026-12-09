/**
 * Tag de afiliado da Amazon (ex.: sualoja-20). Na Amazon o link de afiliado é o link do produto
 * com ?tag=. Colamos a tag da pessoa nos links da Amazon que vierem sem ela; link curto (amzn.to)
 * fica como está, porque já sai do painel da Amazon com a tag dentro.
 */

export const AMAZON_TAG_RE = /^[a-z0-9][a-z0-9-]{1,48}-\d{2}$/i;

export function isAmazonTag(tag: string): boolean {
  return AMAZON_TAG_RE.test(tag.trim());
}

export function withAmazonTag(url: string | null, tag: string | null | undefined): string | null {
  if (!url || !tag || !isAmazonTag(tag)) return url;
  try {
    const u = new URL(url);
    if (!/(^|\.)amazon\.com(\.br)?$/i.test(u.hostname)) return url;
    if (u.searchParams.get('tag')) return url;
    u.searchParams.set('tag', tag.trim());
    return u.toString();
  } catch {
    return url;
  }
}
