import TipsView from '@/components/painel/TipsView';
import { currentAccount } from '@/lib/auth/session';
import { getHistory } from '@/lib/painel/queries';

export default async function DicasPage() {
  const account = await currentAccount();
  return <TipsView history={await getHistory(account)} demo={!account} />;
}
