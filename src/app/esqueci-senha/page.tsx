import type { Metadata } from 'next';
import { ForgotForm } from '@/components/auth/PasswordForms';
import { authEnabled } from '@/lib/auth/session';

export const metadata: Metadata = { title: 'Esqueci minha senha · Domu Sales', robots: { index: false } };

export default function EsqueciSenhaPage() {
  return <ForgotForm demo={!authEnabled()} />;
}
