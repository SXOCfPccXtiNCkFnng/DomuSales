import type { Metadata } from 'next';
import { PageHeader } from '@/components/painel/ui';
import SettingsView from '@/components/painel/SettingsView';
import { authEnabled, currentAccount } from '@/lib/auth/session';
import { getSettingsData } from '@/lib/account/queries';
import { getIntegrations } from '@/lib/account/integrations';

export const metadata: Metadata = { title: 'Configurações · Domu Sales', robots: { index: false } };

export default async function ConfiguracoesPage() {
  const account = authEnabled() ? await currentAccount() : null;
  const [data, integrations] = await Promise.all([getSettingsData(account), getIntegrations(account)]);
  return (
    <>
      <PageHeader title="Configurações" subtitle="Seu perfil, segurança, plano, avisos e dados da conta." />
      <SettingsView data={data} storeCount={data.counts.stores} integrations={integrations} />
    </>
  );
}
