import 'server-only';
import { headers } from 'next/headers';
import { supabaseAdmin } from '@/lib/supabase';

/**
 * Registros de acesso (Marco Civil, art. 15): guarda quem, quando, IP e navegador por 6 meses.
 * Nunca derruba a ação: se a tabela ainda não existe (0013 sem rodar) ou o banco falhar, segue.
 */

export type AccessEvent =
  'cadastro' | 'entrou' | 'senha_errada' | 'saiu' | 'pediu_senha_nova' | 'senha_redefinida' | 'senha_trocada' | 'email_trocado' | 'saiu_outros_aparelhos' | 'conta_excluida';

/** Meses que a lei pede; a limpeza apaga o que passar disso (com uns dias de folga). */
export const ACCESS_LOG_DAYS = 190;

export async function clientInfo() {
  const h = await headers();
  // Na Vercel, o primeiro IP de x-forwarded-for é o do aparelho da pessoa.
  const ip = (h.get('x-forwarded-for')?.split(',')[0] ?? h.get('x-real-ip') ?? '').trim().slice(0, 64) || null;
  const userAgent = h.get('user-agent')?.slice(0, 300) ?? null;
  return { ip, userAgent };
}

export async function logAccess(event: AccessEvent, who: { accountId?: string | null; email?: string | null }) {
  const db = supabaseAdmin();
  if (!db) return;
  try {
    const { ip, userAgent } = await clientInfo();
    await db.from('access_logs').insert({
      account_id: who.accountId ?? null,
      email: who.email?.slice(0, 320) ?? null,
      event,
      ip,
      user_agent: userAgent,
    });
  } catch {
    // Registro não pode impedir a pessoa de entrar.
  }
}

/** Apaga registros com mais de 6 meses (roda no cron). Devolve quantos saíram. */
export async function purgeOldAccessLogs(): Promise<number> {
  const db = supabaseAdmin();
  if (!db) return 0;
  const cutoff = new Date(Date.now() - ACCESS_LOG_DAYS * 864e5).toISOString();
  const { count } = await db.from('access_logs').delete({ count: 'exact' }).lt('created_at', cutoff);
  return count ?? 0;
}
