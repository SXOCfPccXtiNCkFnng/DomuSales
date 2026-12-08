import type { Metadata } from 'next';
import { redirect } from 'next/navigation';
import AuthForm from '@/components/auth/AuthForm';
import { authEnabled, currentAccount } from '@/lib/auth/session';
import { safeNext } from '@/lib/auth/rules';

export const metadata: Metadata = { title: 'Entrar · Domu Sales' };

export default async function EntrarPage({ searchParams }: { searchParams: Promise<{ next?: string }> }) {
  const { next } = await searchParams;
  if (await currentAccount()) redirect(safeNext(next));
  return <AuthForm mode="login" next={safeNext(next)} demo={!authEnabled()} />;
}
