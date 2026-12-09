import TipsView from '@/components/painel/TipsView';
import { currentAccount } from '@/lib/auth/session';
import { aiEnabled } from '@/lib/ai/store-ai';
import { buildFacts, weeklyTips } from '@/lib/ai/tips';
import { getAccountProducts, getHistory, getPrograms } from '@/lib/painel/queries';

export default async function DicasPage() {
  const account = await currentAccount();
  const history = await getHistory(account);
  if (!account) return <TipsView history={history} demo tips={null} aiOn={false} />;
  const [products, programs] = await Promise.all([getAccountProducts(account), getPrograms(account)]);
  const { tips } = await weeklyTips(account.id, buildFacts(products, history, programs), products);
  return <TipsView history={history} demo={false} tips={tips} aiOn={aiEnabled()} />;
}
