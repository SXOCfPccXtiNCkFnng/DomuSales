'use server';

import { after } from 'next/server';
import { revalidatePath, revalidateTag } from 'next/cache';
import { supabaseAdmin } from '@/lib/supabase';
import { currentAccount } from '@/lib/auth/session';
import { credentialsKeyConfigured, seal } from '@/lib/crypto/secret-box';
import { ShopeeApiError, testShopeeConnection, type ShopeeCreds } from './affiliate';
import { loadShopeeCreds } from './creds';
import { syncShopeeAccount } from './sync';
import { getTrendingProducts, isOfferSort } from './offers';
import type { Product } from '@/lib/demo';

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
  if (appId.length < 3 || appId.length > 80) return { ok: false, error: 'Cole o AppID que aparece em Abrir API, no painel de afiliados da Shopee.' };
  if (secret.length < 8 || secret.length > 200) return { ok: false, error: 'Cole a Senha que aparece em Abrir API, no painel de afiliados da Shopee.' };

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

  // Traz as vendas dos últimos 90 dias logo depois de responder (a pessoa não espera).
  const db = c.db;
  const accountId = c.account.id;
  after(async () => {
    await syncShopeeAccount(db, accountId, { appId, secret }, { days: 90 });
    revalidatePath('/painel', 'layout');
  });

  revalidateTag('shopee-offers');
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

  revalidateTag('shopee-offers');
  revalidatePath('/painel/programas');
  revalidatePath('/painel/produtos');
  return { ok: true };
}

export type SyncNowResult = { ok: true; demo?: boolean; message: string } | { ok: false; error: string };

/** "Atualizar agora": vendas dos últimos 30 dias e preços. No máximo uma vez a cada 5 minutos. */
export async function syncShopeeNowAction(): Promise<SyncNowResult> {
  const c = await ctx();
  if (c.demo) return { ok: true, demo: true, message: 'Demonstração: na conta de verdade, as vendas da Shopee entram aqui.' };
  if ('error' in c) return { ok: false, error: c.error! };
  const { data: row } = await c.db
    .from('affiliate_accounts')
    .select('last_sync_at')
    .eq('account_id', c.account.id)
    .eq('channel', 'SHOPEE')
    .maybeSingle<{ last_sync_at: string | null }>();
  const last = row?.last_sync_at ? new Date(row.last_sync_at).getTime() : 0;
  if (Date.now() - last < 5 * 60_000) return { ok: false, error: 'Acabou de atualizar. Tente de novo em alguns minutos.' };
  const creds = await loadShopeeCreds(c.account.id);
  if (!creds) return { ok: false, error: 'Conecte a Shopee primeiro.' };
  const r = await syncShopeeAccount(c.db, c.account.id, creds, { days: 30 });
  revalidatePath('/painel', 'layout');
  if (r.error) return { ok: false, error: r.error };
  const parts = [r.sales === 1 ? '1 venda' : `${r.sales} vendas`, r.prices === 1 ? '1 preço atualizado' : `${r.prices} preços atualizados`];
  if (r.relinked) parts.push(r.relinked === 1 ? '1 link trocado pelo seu de afiliado' : `${r.relinked} links trocados pelos seus de afiliado`);
  return { ok: true, message: `Pronto: ${parts.join(', ')}.` };
}

/** "Ver mais produtos" no Em alta: a próxima página da mesma busca e ordem. */
export async function moreOffersAction(input: { keyword?: string; sort?: string; page: number }): Promise<{ ok: true; products: Product[] } | { ok: false; error: string }> {
  const page = Math.floor(Number(input?.page));
  if (!Number.isFinite(page) || page < 2 || page > 50) return { ok: false, error: 'Página inválida.' };
  const account = await currentAccount();
  if (!account) return { ok: true, products: [] };
  const keyword = String(input?.keyword ?? '')
    .trim()
    .slice(0, 80);
  const sort = isOfferSort(input?.sort) ? input.sort : undefined;
  const r = await getTrendingProducts(account, { keyword, sort, page });
  if (r.error) return { ok: false, error: r.error };
  return { ok: true, products: r.products };
}
