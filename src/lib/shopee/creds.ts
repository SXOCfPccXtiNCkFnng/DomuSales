import 'server-only';
import { supabaseAdmin } from '@/lib/supabase';
import { open } from '@/lib/crypto/secret-box';
import type { ShopeeCreds } from './affiliate';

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
