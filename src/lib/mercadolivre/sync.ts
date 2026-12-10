import 'server-only';
import type { SupabaseClient } from '@supabase/supabase-js';
import { markError, mlGet, MlApiError, ML_PROVIDER, sellerToken } from './seller';

/**
 * Sincroniza a loja do vendedor no Mercado Livre:
 * 1. Anúncios ativos e pausados → seller_listings (os encerrados saem da lista).
 * 2. Produtos que a pessoa já colocou numa loja (canal ML_LOJA, external_id = id do anúncio):
 *    preço, preço antigo e foto acompanham o anúncio; o nome que ela editou fica.
 * 3. Pedidos pagos → sales (canal ML_LOJA, um por item do pedido); cancelados saem.
 */

export type MlSyncResult = { listings: number; prices: number; sales: number; removed: number; error?: string };

const MAX_LISTINGS = 5000;
const ITEMS_BATCH = 20;
const ORDERS_PAGE = 50;
const MAX_ORDERS = 2000;

type Item = {
  id: string;
  title: string;
  price: number | null;
  original_price: number | null;
  permalink: string;
  status: string;
  available_quantity?: number;
  sold_quantity?: number;
  secure_thumbnail?: string;
  thumbnail?: string;
  pictures?: { secure_url?: string; url?: string }[];
};

type Order = {
  id: number;
  status: string;
  date_created: string;
  date_closed?: string | null;
  order_items: { item: { id: string; title: string }; quantity: number; unit_price: number }[];
};

const https = (u?: string) => (u ? u.replace(/^http:/, 'https:') : null);
const money = (n: unknown) => {
  const v = Number(n);
  return Number.isFinite(v) && v > 0 ? Math.round(v * 100) / 100 : null;
};
/** Data no formato que a busca de pedidos do ML aceita (2026-12-01T00:00:00.000-00:00). */
const mlDate = (d: Date) => d.toISOString().replace('Z', '-00:00');

/** Ids de todos os anúncios do vendedor (busca "scan": passa de 1.000 sem limite de página). */
async function listingIds(token: string, sellerId: number): Promise<string[]> {
  const ids: string[] = [];
  let scroll: string | undefined;
  for (let i = 0; i < 100 && ids.length < MAX_LISTINGS; i++) {
    const q = new URLSearchParams({ search_type: 'scan', limit: '100' });
    if (scroll) q.set('scroll_id', scroll);
    const page = await mlGet<{ results?: string[]; scroll_id?: string }>(`/users/${sellerId}/items/search?${q}`, token);
    const got = page.results ?? [];
    if (!got.length) break;
    ids.push(...got);
    scroll = page.scroll_id;
    if (!scroll) break;
  }
  return Array.from(new Set(ids)).slice(0, MAX_LISTINGS);
}

async function itemsById(token: string, ids: string[]): Promise<Item[]> {
  const out: Item[] = [];
  const attrs = 'id,title,price,original_price,permalink,status,available_quantity,sold_quantity,secure_thumbnail,thumbnail,pictures';
  for (let i = 0; i < ids.length; i += ITEMS_BATCH) {
    const chunk = ids.slice(i, i + ITEMS_BATCH);
    const res = await mlGet<{ code: number; body: Item }[]>(`/items?ids=${chunk.join(',')}&attributes=${attrs}`, token);
    for (const r of res) if (r.code === 200 && r.body?.id) out.push(r.body);
  }
  return out;
}

export async function syncMlSeller(db: SupabaseClient, accountId: string, { days = 7 }: { days?: number } = {}): Promise<MlSyncResult> {
  const result: MlSyncResult = { listings: 0, prices: 0, sales: 0, removed: 0 };
  const auth = await sellerToken(db, accountId);
  if (!auth) return { ...result, error: 'Conecte a sua conta do Mercado Livre de novo.' };
  const { token, sellerId } = auth;
  try {
    // 1. Anúncios.
    const items = (await itemsById(token, await listingIds(token, sellerId))).filter((it) => it.status === 'active' || it.status === 'paused');
    const now = new Date().toISOString();
    const rows = items.map((it) => {
      const price = money(it.price);
      const old = money(it.original_price);
      return {
        account_id: accountId,
        provider: ML_PROVIDER,
        external_id: it.id.slice(0, 40),
        title: String(it.title).slice(0, 300),
        price,
        old_price: old && price && old > price ? old : null,
        image_url: https(it.pictures?.[0]?.secure_url || it.pictures?.[0]?.url) ?? https(it.secure_thumbnail || it.thumbnail),
        permalink: it.permalink,
        status: it.status,
        available_qty: Number.isFinite(it.available_quantity) ? it.available_quantity : null,
        sold_qty: Number.isFinite(it.sold_quantity) ? it.sold_quantity : null,
        synced_at: now,
      };
    });
    for (let i = 0; i < rows.length; i += 500) {
      const { error } = await db.from('seller_listings').upsert(rows.slice(i, i + 500), { onConflict: 'account_id,provider,external_id' });
      if (error) throw new Error(`Não deu para gravar os anúncios: ${error.message}`);
    }
    result.listings = rows.length;
    // Anúncios que não vieram (encerrados ou apagados) saem da lista.
    await db.from('seller_listings').delete().eq('account_id', accountId).eq('provider', ML_PROVIDER).lt('synced_at', now);

    // 2. Produtos que estão nas lojas acompanham o anúncio.
    const byId = new Map(rows.map((r) => [r.external_id, r]));
    const { data: prods } = await db
      .from('products')
      .select('id, external_id, image_url')
      .eq('account_id', accountId)
      .eq('channel', 'ML_LOJA')
      .returns<{ id: string; external_id: string | null; image_url: string | null }[]>();
    const productByItem = new Map<string, string>();
    for (const p of prods ?? []) {
      if (!p.external_id) continue;
      productByItem.set(p.external_id, p.id);
      const l = byId.get(p.external_id);
      if (!l) continue;
      const patch: Record<string, unknown> = { price: l.price, old_price: l.old_price, affiliate_url: l.permalink, updated_at: now };
      if (!p.image_url && l.image_url) patch.image_url = l.image_url;
      await db.from('products').update(patch).eq('id', p.id).eq('account_id', accountId);
      result.prices++;
    }

    // 3. Pedidos dos últimos dias.
    const from = new Date(Date.now() - Math.min(Math.max(days, 1), 90) * 86_400_000);
    const upserts: Record<string, unknown>[] = [];
    const cancelled: string[] = [];
    for (let offset = 0; offset < MAX_ORDERS; offset += ORDERS_PAGE) {
      const q = new URLSearchParams({ seller: String(sellerId), 'order.date_created.from': mlDate(from), sort: 'date_desc', limit: String(ORDERS_PAGE), offset: String(offset) });
      const page = await mlGet<{ results?: Order[]; paging?: { total?: number } }>(`/orders/search?${q}`, token);
      for (const o of page.results ?? []) {
        for (const oi of o.order_items ?? []) {
          const externalId = `${o.id}:${oi.item?.id ?? ''}`.slice(0, 120);
          if (o.status === 'cancelled' || o.status === 'invalid') {
            cancelled.push(externalId);
            continue;
          }
          if (o.status !== 'paid') continue;
          const qty = Math.max(1, Number(oi.quantity) || 1);
          upserts.push({
            account_id: accountId,
            channel: 'ML_LOJA',
            external_id: externalId,
            product_id: productByItem.get(oi.item?.id) ?? null,
            description: (qty > 1 ? `${oi.item?.title} (${qty} un.)` : String(oi.item?.title ?? 'Venda no Mercado Livre')).slice(0, 300),
            amount: Math.round(Number(oi.unit_price) * qty * 100) / 100,
            commission: null,
            status: 'COMPLETED',
            sold_at: new Date(o.date_closed || o.date_created).toISOString(),
          });
        }
      }
      const total = page.paging?.total ?? 0;
      if (!page.results?.length || offset + ORDERS_PAGE >= total) break;
    }
    for (let i = 0; i < upserts.length; i += 500) {
      const { error } = await db.from('sales').upsert(upserts.slice(i, i + 500), { onConflict: 'channel,external_id' });
      if (error) throw new Error(`Não deu para gravar as vendas: ${error.message}`);
      result.sales += Math.min(500, upserts.length - i);
    }
    if (cancelled.length) {
      const { count } = await db.from('sales').delete({ count: 'exact' }).eq('account_id', accountId).eq('channel', 'ML_LOJA').in('external_id', cancelled);
      result.removed = count ?? 0;
    }

    await db.from('seller_connections').update({ status: 'CONNECTED', last_sync_at: now, last_error: null }).eq('account_id', accountId).eq('provider', ML_PROVIDER);
  } catch (e) {
    result.error = e instanceof Error ? e.message : 'Falha ao sincronizar com o Mercado Livre.';
    if (e instanceof MlApiError && (e.status === 401 || e.status === 403)) await markError(db, accountId, 'O Mercado Livre recusou o acesso. Conecte de novo.');
    else
      await db
        .from('seller_connections')
        .update({ last_error: result.error.slice(0, 300) })
        .eq('account_id', accountId)
        .eq('provider', ML_PROVIDER);
  }
  return result;
}
