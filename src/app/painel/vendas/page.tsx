import SalesView from '@/components/painel/SalesView';
import { currentAccount } from '@/lib/auth/session';
import { getHistory, getRecentSales } from '@/lib/painel/queries';

export default async function VendasPage() {
  const account = await currentAccount();
  const [history, recent] = await Promise.all([getHistory(account), getRecentSales(account)]);
  return <SalesView history={history} recent={recent} demo={!account} />;
}
