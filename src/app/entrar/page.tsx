import type { Metadata } from 'next';
import { redirect } from 'next/navigation';
import AuthForm from '@/components/auth/AuthForm';
import { authEnabled, currentAccount } from '@/lib/auth/session';
import { checkEmail, normalizeEmail, safeNext } from '@/lib/auth/rules';

export const metadata: Metadata = { title: 'Entrar · Domu Sales' };

export default async function EntrarPage({
  searchParams,
}: {
  searchParams: Promise<{ next?: string; cadastro?: string; email?: string; senha?: string }>;
}) {
  const { next, cadastro, email, senha } = await searchParams;
  const account = await currentAccount();
  if (account) redirect(account.planChosen ? safeNext(next) : '/escolher-plano');

  const emailPrefill = email && !checkEmail(normalizeEmail(email)) ? normalizeEmail(email) : undefined;

  return (
    <AuthForm
      mode="login"
      next={safeNext(next)}
      demo={!authEnabled()}
      justRegistered={cadastro === 'ok'}
      justReset={senha === 'ok'}
      emailPrefill={emailPrefill}
    />
  );
}
