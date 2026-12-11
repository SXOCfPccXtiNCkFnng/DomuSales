import type { Metadata } from 'next';
import StartSelling from '@/components/painel/StartSelling';
import { currentAccount } from '@/lib/auth/session';
import { getPrograms, getStoresOverview } from '@/lib/painel/queries';
import type { JourneyCheck } from '@/lib/learn/content';
import { mlSellerConfigured } from '@/lib/mercadolivre/seller';
import { shopeeSellerConfigured } from '@/lib/shopee/seller';

export const metadata: Metadata = { title: 'Comece a vender · Domu Sales' };

const TABS = ['caminho', 'aprender', 'tutorial', 'cursos'] as const;
export type StartTab = (typeof TABS)[number];

/** "Comece a vender": passo a passo, aulas de venda, tutorial da plataforma e cursos gratuitos. */
export default async function ComecePage({ searchParams }: { searchParams: Promise<{ aba?: string }> }) {
  const account = await currentAccount();
  const [stores, programs] = await Promise.all([getStoresOverview(account), getPrograms(account)]);
  const { aba } = await searchParams;
  // Passos marcados sozinhos pelos números da conta (os outros a pessoa marca em "Já fiz").
  const auto: Record<Exclude<JourneyCheck, 'manual'>, boolean> = {
    store_live: stores.some((s) => s.published),
    products_12: stores.some((s) => s.productCount >= 12),
    program: programs.active.length > 0,
    first_click: stores.some((s) => s.clicks > 0),
    first_sale: stores.some((s) => s.sales > 0),
  };
  return (
    <StartSelling
      auto={auto}
      accountKey={account?.id ?? 'demo'}
      pro={!account || account.plan === 'PRO'}
      sellerOrigin={mlSellerConfigured() ? 'ml' : shopeeSellerConfigured() ? 'shopee' : null}
      tab={(TABS as readonly string[]).includes(aba ?? '') ? (aba as StartTab) : 'caminho'}
    />
  );
}
