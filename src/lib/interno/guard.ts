import { notFound } from 'next/navigation';
import type { SupabaseClient } from '@supabase/supabase-js';
import { currentAccount, type Account } from '@/lib/auth/session';
import { supabaseAdmin } from '@/lib/supabase';

/**
 * Painel interno da operação (/interno). Só entra quem está logado com um e-mail da lista
 * PLATFORM_ADMIN_EMAILS (separados por vírgula). Sem a lista, sem banco ou fora dela: 404,
 * para não revelar que a página existe. Mesmo modelo do /interno do PainelDomu.
 */
export function adminEmails(): string[] {
  return (process.env.PLATFORM_ADMIN_EMAILS || '')
    .split(/[,;\s]+/)
    .map((e) => e.trim().toLowerCase())
    .filter((e) => e.includes('@'));
}

export function isAdminEmail(email: string | null | undefined): boolean {
  const list = adminEmails();
  const e = String(email || '')
    .trim()
    .toLowerCase();
  return Boolean(e) && list.includes(e);
}

/** Para ações: devolve a conta e o banco, ou null quando não é admin. */
export async function adminOrNull(): Promise<{
  account: Account;
  db: SupabaseClient;
} | null> {
  const db = supabaseAdmin();
  if (!db || adminEmails().length === 0) return null;
  const account = await currentAccount();
  if (!account || !isAdminEmail(account.email)) return null;
  return { account, db };
}

/** Para páginas: quem não é admin vê a página de "não encontrada". */
export async function requireAdmin(): Promise<{
  account: Account;
  db: SupabaseClient;
}> {
  const gate = await adminOrNull();
  if (!gate) notFound();
  return gate;
}
