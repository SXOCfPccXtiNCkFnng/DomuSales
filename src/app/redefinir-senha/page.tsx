import type { Metadata } from 'next';
import { ResetForm } from '@/components/auth/PasswordForms';
import { checkResetToken } from '@/lib/auth/reset-actions';

export const metadata: Metadata = { title: 'Criar senha nova · Domu Sales', robots: { index: false }, referrer: 'no-referrer' };

export default async function RedefinirSenhaPage({ searchParams }: { searchParams: Promise<{ token?: string }> }) {
  const token = String((await searchParams).token ?? '');
  const valid = (await checkResetToken(token)) === 'ok';
  return <ResetForm token={token} valid={valid} />;
}
