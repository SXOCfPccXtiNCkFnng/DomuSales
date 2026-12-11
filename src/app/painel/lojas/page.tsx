import StoresView from '@/components/painel/StoresView';
import { currentAccount } from '@/lib/auth/session';
import { planById, storesLimit } from '@/lib/plans';
import { getStoresOverview } from '@/lib/painel/queries';

export default async function LojasPage() {
  const account = await currentAccount();
  const stores = await getStoresOverview(account);
  const plan = planById(account?.plan ?? 'ESSENCIAL');
  return <StoresView stores={stores} demo={!account} maxStores={account ? storesLimit(plan) : null} planName={plan.name} />;
}
