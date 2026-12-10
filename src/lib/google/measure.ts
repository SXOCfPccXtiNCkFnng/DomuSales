import 'server-only';

import { supabaseAdmin } from '@/lib/supabase';
import { currentAccount } from '@/lib/auth/session';
import { billingAccess } from '@/lib/billing/access';
import { pagespeedEnabled, PageSpeedError } from './pagespeed';
import { getSavedPageSpeed, measurePageSpeed, PS_MIN_MINUTES } from './queries';
import type { PageSpeedPair } from './types';

/**
 * Mede a nota do Google de uma loja da própria conta (celular e computador). Leva de 30 s a 1 min.
 * Chamado pela rota /api/google/medir, não por server action: uma server action pendente segura a
 * navegação do painel até terminar (a pessoa não conseguia sair da tela enquanto media).
 */
export async function measureStore(slug: string): Promise<{ ok: true; data: PageSpeedPair } | { ok: false; error: string }> {
  if (!pagespeedEnabled()) return { ok: false, error: 'A nota do Google ainda não está ligada.' };
  const db = supabaseAdmin();
  const account = await currentAccount();
  if (!db || !account) return { ok: false, error: 'Sua sessão terminou. Entre de novo.' };
  if (!(await billingAccess(account)).ok) return { ok: false, error: 'Sua assinatura está pendente.' };

  const { data: store } = await db
    .from('stores')
    .select('id, slug, published')
    .eq('account_id', account.id)
    .eq('slug', String(slug ?? ''))
    .maybeSingle<{ id: string; slug: string; published: boolean }>();
  if (!store) return { ok: false, error: 'Loja não encontrada.' };
  if (!store.published) return { ok: false, error: 'Coloque a loja no ar para o Google conseguir medir.' };

  // Medição recente: devolve a que já existe (o Google também limita quantas medições por minuto).
  const saved = await getSavedPageSpeed(db, store.id);
  const last = saved?.mobile?.fetchedAt ?? saved?.desktop?.fetchedAt;
  if (saved && last && Date.now() - new Date(last).getTime() < PS_MIN_MINUTES * 60_000) return { ok: true, data: saved };

  try {
    return { ok: true, data: await measurePageSpeed(db, store.id, store.slug) };
  } catch (e) {
    return { ok: false, error: e instanceof PageSpeedError ? e.message : 'O Google não conseguiu medir agora. Tente de novo em alguns minutos.' };
  }
}
