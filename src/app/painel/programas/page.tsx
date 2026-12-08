import ProgramsView from '@/components/painel/ProgramsView';
import { currentAccount } from '@/lib/auth/session';
import { getHistory, getPrograms } from '@/lib/painel/queries';

export default async function ProgramasPage() {
  const account = await currentAccount();
  const [history, programs] = await Promise.all([getHistory(account), getPrograms(account)]);
  return (
    <ProgramsView
      history={history}
      active={programs.active}
      tags={programs.tags}
      connections={programs.connections}
      demo={!account}
    />
  );
}
