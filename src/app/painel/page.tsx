import Dashboard from '@/components/painel/Dashboard';
import Onboarding from '@/components/painel/Onboarding';
import { currentAccount } from '@/lib/auth/session';
import { getAccountProducts, getHistory, getStoresOverview } from '@/lib/painel/queries';

export default async function PainelHome() {
  const account = await currentAccount();
  const firstName = account?.name.trim().split(/\s+/)[0] || 'Ana';
  const stores = await getStoresOverview(account);
  // Conta nova, sem loja: primeiros passos no lugar dos números.
  if (account && stores.length === 0) return <Onboarding firstName={firstName} />;
  const [history, products] = await Promise.all([getHistory(account), getAccountProducts(account)]);
  const live = stores.find((s) => s.published) ?? null;
  return <Dashboard firstName={firstName} storeSlug={live?.slug ?? null} history={history} products={products} demo={!account} />;
}
