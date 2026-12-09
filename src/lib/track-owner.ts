import type { SupabaseClient } from '@supabase/supabase-js';
import { cookies } from 'next/headers';
import { currentAccount } from '@/lib/auth/session';
import { SESSION_COOKIE } from '@/lib/auth/rules';

/**
 * O dono olhando a própria loja não conta como visita nem clique.
 * Só consulta o banco quando há cookie de sessão (quem compra quase nunca tem).
 */
export async function isOwnerViewing(db: SupabaseClient, target: { storeSlug?: string; productId?: string }): Promise<boolean> {
  if (!(await cookies()).get(SESSION_COOKIE)?.value) return false;
  const account = await currentAccount();
  if (!account) return false;
  if (target.productId) {
    const { data } = await db.from('products').select('account_id').eq('id', target.productId).maybeSingle();
    if (data?.account_id === account.id) return true;
  }
  if (target.storeSlug) {
    const { data } = await db.from('stores').select('account_id').eq('slug', target.storeSlug).maybeSingle();
    if (data?.account_id === account.id) return true;
  }
  return false;
}
