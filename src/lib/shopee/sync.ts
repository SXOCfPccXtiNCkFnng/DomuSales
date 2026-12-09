import 'server-only';
import type { SupabaseClient } from '@supabase/supabase-js';
import { fetchConversions, fetchOfferById, ShopeeApiError, type ShopeeCreds } from './affiliate';
import { relinkShopeeProducts } from './relink';

/**
 * Sincroniza uma conta com a Shopee:
 * 1. Vendas (relatório de conversões) → tabela sales, uma linha por item de pedido.
 *    PENDING e COMPLETED entram (e atualizam); CANCELLED sai; UNPAID espera.
 * 2. Preço dos produtos salvos que vieram da Shopee (external_id "shopId:itemId").
 *    O nome que a pessoa editou fica; preço, preço antigo e comissão se atualizam.
 */

export type SyncResult = { sales: number; removed: number; prices: number; relinked: number; error?: string };

const DAY = 86_400;
const WINDOW_DAYS = 30;
const PRICE_BATCH = 60;

export async function syncShopeeAccount(db: SupabaseClient, accountId: string, creds: ShopeeCreds, { days = 7 }: { days?: number } = {}): Promise<SyncResult> {
  const result: SyncResult = { sales: 0, removed: 0, prices: 0, relinked: 0 };
  try {
    // 0. Links comuns (produtos escolhidos antes de conectar) viram links de afiliado da pessoa.
    result.relinked = await relinkShopeeProducts(db, accountId, creds);

    // Produtos da conta que vieram da Shopee, para ligar a venda ao produto.
    const { data: prods } = await db
      .from('products')
      .select('id, external_id, image_url')
      .eq('account_id', accountId)
      .eq('channel', 'SHOPEE')
      .not('external_id', 'is', null)
      .returns<{ id: string; external_id: string; image_url: string | null }[]>();
    const byItem = new Map<string, string>();
    for (const p of prods ?? []) {
      const itemId = p.external_id.split(':')[1] ?? p.external_id;
      byItem.set(itemId, p.id);
    }

    // 1. Vendas, em janelas de 30 dias (a Shopee limita o intervalo de cada consulta).
    const now = Math.floor(Date.now() / 1000);
    const start = now - Math.min(Math.max(days, 1), 90) * DAY;
    for (let from = start; from < now; from += WINDOW_DAYS * DAY) {
      const to = Math.min(now, from + WINDOW_DAYS * DAY);
      const items = await fetchConversions(creds, from, to);
      const upserts: Record<string, unknown>[] = [];
      const cancelled: string[] = [];
      for (const it of items) {
        if (!it.orderId || !it.itemId) continue;
        const externalId = `${it.orderId}:${it.itemId}:${it.modelId || 0}`.slice(0, 120);
        if (it.orderStatus === 'CANCELLED') {
          cancelled.push(externalId);
          continue;
        }
        if (it.orderStatus !== 'PENDING' && it.orderStatus !== 'COMPLETED') continue;
        upserts.push({
          account_id: accountId,
          channel: 'SHOPEE',
          external_id: externalId,
          product_id: byItem.get(it.itemId) ?? null,
          description: it.qty > 1 ? `${it.itemName} (${it.qty} un.)` : it.itemName,
          amount: Math.round(it.amount * 100) / 100,
          commission: Math.round(it.commission * 100) / 100,
          status: it.orderStatus,
          sold_at: new Date((it.purchaseTime || to) * 1000).toISOString(),
        });
      }
      for (let i = 0; i < upserts.length; i += 500) {
        const { error } = await db.from('sales').upsert(upserts.slice(i, i + 500), { onConflict: 'channel,external_id' });
        if (error) throw new Error(`Não deu para gravar as vendas: ${error.message}`);
        result.sales += Math.min(500, upserts.length - i);
      }
      if (cancelled.length) {
        const { count } = await db.from('sales').delete({ count: 'exact' }).eq('account_id', accountId).eq('channel', 'SHOPEE').in('external_id', cancelled);
        result.removed += count ?? 0;
      }
    }

    // 2. Preços: os que estão há mais tempo sem atualizar primeiro.
    const { data: stale } = await db
      .from('products')
      .select('id, external_id, image_url')
      .eq('account_id', accountId)
      .eq('channel', 'SHOPEE')
      .not('external_id', 'is', null)
      .order('updated_at', { ascending: true, nullsFirst: true })
      .limit(PRICE_BATCH)
      .returns<{ id: string; external_id: string; image_url: string | null }[]>();
    for (const p of stale ?? []) {
      const [shopId, itemId] = p.external_id.split(':');
      if (!shopId || !itemId) continue;
      const offer = await fetchOfferById(creds, shopId, itemId).catch((e) => {
        if (e instanceof ShopeeApiError && e.code === 10030) throw e; // limite de consultas: para por aqui
        return null;
      });
      const patch: Record<string, unknown> = { updated_at: new Date().toISOString() };
      if (offer) {
        patch.price = offer.price;
        patch.old_price = offer.oldPrice ?? null;
        patch.commission_pct = offer.commissionPct || null;
        if (!p.image_url && offer.image) patch.image_url = offer.image;
        result.prices++;
      }
      await db.from('products').update(patch).eq('id', p.id).eq('account_id', accountId);
    }

    await db.from('affiliate_accounts').update({ sync_status: 'CONNECTED', last_sync_at: new Date().toISOString() }).eq('account_id', accountId).eq('channel', 'SHOPEE');
  } catch (e) {
    result.error = e instanceof Error ? e.message : 'Falha ao sincronizar com a Shopee.';
    // Chave recusada: marca a conexão com erro para a tela Programas avisar.
    if (e instanceof ShopeeApiError && (e.code === 10020 || e.code === 10035)) {
      await db.from('affiliate_accounts').update({ sync_status: 'ERROR' }).eq('account_id', accountId).eq('channel', 'SHOPEE');
    }
  }
  return result;
}
