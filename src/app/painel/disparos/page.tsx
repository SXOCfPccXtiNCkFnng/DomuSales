import { DispatchView } from '@/components/painel/DispatchView';
import { currentAccount } from '@/lib/auth/session';
import { supabaseAdmin } from '@/lib/supabase';
import { getCampaignsState } from '@/lib/painel-domu/campaigns-server';
import { DEMO_STORES } from '@/lib/demo';

export default async function DisparosPage() {
  const account = await currentAccount();
  const state = await getCampaignsState(account);
  let storeName = account?.name ?? 'Sua loja';
  const db = supabaseAdmin();
  if (!db) storeName = DEMO_STORES[0].name;
  if (db && account) {
    const { data } = await db.from('stores').select('name').eq('account_id', account.id).eq('published', true).order('created_at').limit(1).maybeSingle<{ name: string }>();
    if (data?.name) storeName = data.name;
  }
  return <DispatchView state={state} isPro={account?.plan === 'PRO'} storeName={storeName} />;
}
