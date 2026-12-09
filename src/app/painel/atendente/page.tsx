import { AttendantView } from '@/components/painel/AttendantView';
import { currentAccount } from '@/lib/auth/session';
import { supabaseAdmin } from '@/lib/supabase';
import { metaConfig } from '@/lib/painel-domu/client';
import { getAttendantState } from '@/lib/painel-domu/queries';

export default async function AtendentePage() {
  const account = await currentAccount();
  const state = await getAttendantState(account);
  let hasOwn = false;
  const db = supabaseAdmin();
  if (db && account) {
    const { count } = await db.from('products').select('id', { count: 'exact', head: true }).eq('account_id', account.id).eq('channel', 'ESTOQUE_PROPRIO');
    hasOwn = (count ?? 0) > 0;
  }
  return <AttendantView state={state} hasOwn={hasOwn} meta={metaConfig()} />;
}
