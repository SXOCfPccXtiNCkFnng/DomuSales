'use server';

import { revalidatePath } from 'next/cache';
import { supabaseAdmin } from '@/lib/supabase';
import { currentAccount } from '@/lib/auth/session';
import { credentialsKeyConfigured, seal } from '@/lib/crypto/secret-box';
import { ShopeeApiError, testShopeeConnection, type ShopeeCreds } from './affiliate';

export type ConnectResult = { ok: true; demo?: boolean } | { ok: false; error: string };

type StoredCreds = ShopeeCreds;

async function ctx() {
  const db = supabaseAdmin();
  if (!db) return { demo: true as const };
  const account = await currentAccount();
  if (!account) return { demo: false as const, error: 'Sua sessão terminou. Entre de novo.' };
  return { demo: false as const, db, account };
}

/**
 * Conecta a conta de afiliado da Shopee com o App ID e o Secret da pessoa.
 * Testa a API antes de gravar. Os produtos em alta passam a usar o offerLink dela.
 */
export async function connectShopeeAction(input: { appId: string; secret: string }): Promise<ConnectResult> {
  const appId = String(input?.appId ?? '').trim();
  const secret = String(input?.secret ?? '').trim();
  if (appId.length < 3 || appId.length > 80) return { ok: false, error: 'Informe o App ID que a Shopee te enviou.' };
  if (secret.length < 8 || secret.length > 200) return { ok: false, error: 'Informe o Secret que a Shopee te enviou.' };

  const c = await ctx();
  if (c.demo) {
    // Demonstração sem banco: só confere o formato.
    return { ok: true, demo: true };
  }
  if ('error' in c) return { ok: false, error: c.error! };
  if (!credentialsKeyConfigured()) {
    return { ok: false, error: 'Falta configurar CREDENTIALS_KEY no servidor para guardar as chaves com segurança.' };
  }

  try {
    await testShopeeConnection({ appId, secret });
  } catch (e) {
    const msg = e instanceof ShopeeApiError ? e.message : 'Não deu para falar com a Shopee agora. Tente de novo.';
    return { ok: false, error: msg };
  }

  let sealed: string;
  try {
    sealed = seal(JSON.stringify({ appId, secret } satisfies StoredCreds));
  } catch {
    return { ok: false, error: 'Não deu para guardar as chaves. Confira a CREDENTIALS_KEY no .env.' };
  }

  const { data: existing } = await c.db
    .from('affiliate_accounts')
    .select('affiliate_tag')
    .eq('account_id', c.account.id)
    .eq('channel', 'SHOPEE')
    .maybeSingle<{ affiliate_tag: string | null }>();

  const { error } = await c.db.from('affiliate_accounts').upsert(
    {
      account_id: c.account.id,
      channel: 'SHOPEE',
      affiliate_tag: existing?.affiliate_tag ?? null,
      credentials: sealed,
      sync_status: 'CONNECTED',
      last_sync_at: new Date().toISOString(),
    },
    { onConflict: 'account_id,channel' },
  );
  if (error) return { ok: false, error: 'Não deu para salvar a conexão. Tente de novo.' };

  revalidatePath('/painel/programas');
  revalidatePath('/painel/produtos');
  return { ok: true };
}

/** Remove só as chaves da API (o programa pode continuar ligado para colar link). */
export async function disconnectShopeeAction(): Promise<ConnectResult> {
  const c = await ctx();
  if (c.demo) return { ok: true, demo: true };
  if ('error' in c) return { ok: false, error: c.error! };

  const { error } = await c.db
    .from('affiliate_accounts')
    .update({ credentials: null, sync_status: 'LINK', last_sync_at: null })
    .eq('account_id', c.account.id)
    .eq('channel', 'SHOPEE');
  if (error) return { ok: false, error: 'Não deu para desconectar. Tente de novo.' };

  revalidatePath('/painel/programas');
  revalidatePath('/painel/produtos');
  return { ok: true };
}
