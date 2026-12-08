import type { Metadata } from 'next';
import { PageHeader } from '@/components/painel/ui';
import SettingsView from '@/components/painel/SettingsView';
import { authEnabled, currentAccount } from '@/lib/auth/session';
import { getSettingsData } from '@/lib/account/queries';

export const metadata: Metadata = { title: 'Configurações · Domu Sales', robots: { index: false } };

export default async function ConfiguracoesPage() {
  const account = authEnabled() ? await currentAccount() : null;
  const data = await getSettingsData(account);
  return (
    <>
      <PageHeader title="Configurações" subtitle="Seu perfil, segurança, plano, avisos e dados da conta." />
      <SettingsView data={data} storeCount={data.counts.stores} />
    </>
  );
}
