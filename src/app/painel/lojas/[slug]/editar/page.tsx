import type { Metadata } from 'next';
import { notFound, redirect } from 'next/navigation';
import StoreWizard from '@/components/painel/StoreWizard';
import DemoStoreEditor from '@/components/painel/DemoStoreEditor';
import { authEnabled, currentAccount } from '@/lib/auth/session';
import { getOwnStoreForEdit, getSavedProducts } from '@/lib/store/queries';

export const metadata: Metadata = { title: 'Editar loja · Domu Sales', robots: { index: false } };

type Props = { params: Promise<{ slug: string }>; searchParams: Promise<{ passo?: string; link?: string; salvos?: string }> };

export default async function EditarLojaPage({ params, searchParams }: Props) {
  const { slug } = await params;
  const sp = await searchParams;
  // ?passo=produtos&link=...: vem da tela Produtos, com o link já colado.
  // ?passo=visual: vem das dicas da tela "Loja no Google".
  const startStep = sp.passo === 'produtos' ? 1 : sp.passo === 'visual' ? 2 : 0;
  const prefillLink = /^https?:\/\//i.test(sp.link ?? '') ? String(sp.link).slice(0, 2000) : '';
  // Demonstração: a loja de teste está só no navegador.
  if (!authEnabled()) return <DemoStoreEditor slug={slug} startStep={startStep} prefillLink={prefillLink} />;
  const account = await currentAccount();
  if (!account) redirect('/entrar');
  const [initial, saved] = await Promise.all([getOwnStoreForEdit(account.id, slug), getSavedProducts(account.id)]);
  if (!initial) notFound();
  return <StoreWizard demo={false} initial={initial} startStep={startStep} prefillLink={prefillLink} saved={saved} pickSaved={sp.salvos ?? ''} />;
}
