import type { Metadata } from 'next';
import { redirect } from 'next/navigation';
import AuthForm from '@/components/auth/AuthForm';
import { authEnabled, currentAccount } from '@/lib/auth/session';
import { parsePlan } from '@/lib/auth/rules';

export const metadata: Metadata = { title: 'Criar conta · Domu Sales' };

export default async function CadastroPage({ searchParams }: { searchParams: Promise<{ plano?: string }> }) {
  if (await currentAccount()) redirect('/painel');
  const { plano } = await searchParams;
  return <AuthForm mode="signup" plan={plano ? parsePlan(plano) : undefined} demo={!authEnabled()} />;
}
