import 'server-only';
import { supabaseAdmin } from '@/lib/supabase';
import { open } from '@/lib/crypto/secret-box';
import type { ShopeeCreds } from './affiliate';
import { parseShopeeId } from '@/lib/links/shopee-tag';

/** Lê as chaves cifradas da Shopee desta conta (só se status = CONNECTED). */
export async function loadShopeeCreds(accountId: string): Promise<ShopeeCreds | null> {
  const db = supabaseAdmin();
  if (!db) return null;
  const { data } = await db
    .from('affiliate_accounts')
    .select('credentials, sync_status')
    .eq('account_id', accountId)
    .eq('channel', 'SHOPEE')
    .maybeSingle<{ credentials: string | null; sync_status: string }>();
  if (!data?.credentials || data.sync_status !== 'CONNECTED') return null;
  try {
    const j = JSON.parse(open(data.credentials)) as ShopeeCreds;
    if (!j?.appId || !j?.secret) return null;
    return { appId: String(j.appId), secret: String(j.secret) };
  } catch {
    return null;
  }
}

/**
 * Chave da própria Domu (SHOPEE_AFFILIATE_APP_ID / SHOPEE_AFFILIATE_SECRET), usada SÓ PARA LER
 * dados públicos de produtos (nome, preço, foto, em alta) de quem ainda não conectou a Shopee.
 * Nunca gera link de afiliado com ela: comissão de cliente não passa pela conta da Domu.
 */
export function platformShopeeCreds(): ShopeeCreds | null {
  const appId = process.env.SHOPEE_AFFILIATE_APP_ID?.trim();
  const secret = process.env.SHOPEE_AFFILIATE_SECRET?.trim();
  return appId && secret ? { appId, secret } : null;
}

/** ID de afiliado salvo pelo link colado em Programas (sem a API), ou null. */
export async function loadShopeeId(accountId: string): Promise<string | null> {
  const db = supabaseAdmin();
  if (!db) return null;
  const { data } = await db.from('affiliate_accounts').select('affiliate_tag').eq('account_id', accountId).eq('channel', 'SHOPEE').maybeSingle<{ affiliate_tag: string | null }>();
  return parseShopeeId(data?.affiliate_tag);
}
