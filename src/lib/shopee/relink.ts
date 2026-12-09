import 'server-only';
import type { SupabaseClient } from '@supabase/supabase-js';
import { generateShortLink, type ShopeeCreds } from './affiliate';

/**
 * Troca os links comuns da Shopee pelos links de afiliado da pessoa.
 * Produtos escolhidos antes de conectar a conta ficam com o link comum (shopee.com.br/...);
 * com a conta conectada, cada um vira um link de afiliado dela. Link curto (s.shopee.com.br,
 * shope.ee) já é de afiliado e fica como está. Roda ao conectar e a cada sincronização.
 */

const MAX_PER_RUN = 200;

export function isPlainShopeeLink(url: string | null): url is string {
  if (!url) return false;
  try {
    const host = new URL(url).hostname.toLowerCase();
    return /(^|\.)shopee\.com\.br$/.test(host) && host !== 's.shopee.com.br';
  } catch {
    return false;
  }
}

export async function relinkShopeeProducts(db: SupabaseClient, accountId: string, creds: ShopeeCreds): Promise<number> {
  const { data } = await db
    .from('products')
    .select('id, affiliate_url, external_id')
    .eq('account_id', accountId)
    .eq('channel', 'SHOPEE')
    .like('affiliate_url', '%shopee.com.br%')
    .limit(MAX_PER_RUN * 2)
    .returns<{ id: string; affiliate_url: string | null; external_id: string | null }[]>();
  const todo = (data ?? []).filter((p) => isPlainShopeeLink(p.affiliate_url)).slice(0, MAX_PER_RUN);

  let done = 0;
  for (const p of todo) {
    const short = await generateShortLink(creds, p.affiliate_url as string).catch(() => null);
    if (!short) continue;
    const { error } = await db.from('products').update({ affiliate_url: short }).eq('id', p.id).eq('account_id', accountId);
    if (!error) done++;
  }
  return done;
}
