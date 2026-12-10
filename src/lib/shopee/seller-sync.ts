import 'server-only';
import type { SupabaseClient } from '@supabase/supabase-js';
import { markShopeeError, shopGet, ShopeeSellerError, SHOPEE_PROVIDER, shopeeSellerToken } from './seller';

/**
 * Sincroniza a loja do vendedor na Shopee (mesma ideia do Mercado Livre, lib/mercadolivre/sync.ts):
 * 1. Anúncios ativos (NORMAL) e escondidos (UNLIST) → seller_listings; os outros saem da lista.
 * 2. Produtos que a pessoa já colocou numa loja (canal SHOPEE_LOJA, external_id = item_id):
 *    preço, preço antigo e foto acompanham o anúncio; o nome que ela editou fica.
 * 3. Pedidos pagos → sales (canal SHOPEE_LOJA, um por item do pedido); cancelados saem.
 * **Nomes dos campos vêm da documentação da Open Platform v2: conferir na primeira conexão de verdade.**
 */

export type ShopeeSellerSyncResult = { listings: number; prices: number; sales: number; removed: number; error?: string };

const MAX_LISTINGS = 5000;
const BATCH = 50;
const MAX_MODEL_CALLS = 300;
const MAX_ORDERS = 3000;
/** A busca de pedidos aceita no máximo 15 dias por vez. */
const WINDOW_DAYS = 15;

type Envelope = { error?: string; message?: string };
type Price = { current_price?: number; original_price?: number };
type BaseItem = {
  item_id: number;
  item_name: string;
  item_status: string;
  has_model?: boolean;
  price_info?: Price[];
  image?: { image_url_list?: string[] };
  stock_info_v2?: { summary_info?: { total_available_stock?: number } };
};
type OrderDetail = {
  order_sn: string;
  order_status: string;
  create_time: number;
  pay_time?: number;
  item_list?: { item_id: number; item_name: string; model_quantity_purchased?: number; model_discounted_price?: number; model_original_price?: number }[];
};

const money = (n: unknown) => {
  const v = Number(n);
  return Number.isFinite(v) && v > 0 ? Math.round(v * 100) / 100 : null;
};
const STATUS: Record<string, string> = { NORMAL: 'active', UNLIST: 'paused' };
const PAID = new Set(['READY_TO_SHIP', 'PROCESSED', 'RETRY_SHIP', 'SHIPPED', 'TO_CONFIRM_RECEIVE', 'COMPLETED']);

export const shopeeItemUrl = (shopId: number, itemId: string | number) => `https://shopee.com.br/product/${shopId}/${itemId}`;

async function itemIds(token: string, shopId: number): Promise<number[]> {
  const ids: number[] = [];
  for (const status of Object.keys(STATUS)) {
    let offset = 0;
    for (let i = 0; i < 100 && ids.length < MAX_LISTINGS; i++) {
      const page = await shopGet<Envelope & { response?: { item?: { item_id: number }[]; has_next_page?: boolean; next_offset?: number } }>(
        '/api/v2/product/get_item_list',
        token,
        shopId,
        { offset, page_size: 100, item_status: status },
      );
      const got = page.response?.item ?? [];
      ids.push(...got.map((it) => it.item_id));
      if (!page.response?.has_next_page || !got.length) break;
      offset = page.response.next_offset ?? offset + got.length;
    }
  }
  return Array.from(new Set(ids)).slice(0, MAX_LISTINGS);
}

export async function syncShopeeSeller(db: SupabaseClient, accountId: string, { days = 7 }: { days?: number } = {}): Promise<ShopeeSellerSyncResult> {
  const result: ShopeeSellerSyncResult = { listings: 0, prices: 0, sales: 0, removed: 0 };
  const auth = await shopeeSellerToken(db, accountId);
  if (!auth) return { ...result, error: 'Conecte a sua loja da Shopee de novo.' };
  const { token, shopId } = auth;
  try {
    // 1. Anúncios: dados básicos, vendidos e (para quem tem variações) o menor preço.
    const ids = await itemIds(token, shopId);
    const base: BaseItem[] = [];
    const sold = new Map<number, number>();
    for (let i = 0; i < ids.length; i += BATCH) {
      const list = ids.slice(i, i + BATCH).join(',');
      const [b, x] = await Promise.all([
        shopGet<Envelope & { response?: { item_list?: BaseItem[] } }>('/api/v2/product/get_item_base_info', token, shopId, { item_id_list: list }),
        shopGet<Envelope & { response?: { item_list?: { item_id: number; sale?: number }[] } }>('/api/v2/product/get_item_extra_info', token, shopId, { item_id_list: list }).catch(
          () => null,
        ),
      ]);
      base.push(...(b.response?.item_list ?? []));
      for (const it of x?.response?.item_list ?? []) if (Number.isFinite(it.sale)) sold.set(it.item_id, Number(it.sale));
    }
    let modelCalls = 0;
    const now = new Date().toISOString();
    const rows: Record<string, unknown>[] = [];
    for (const it of base) {
      const status = STATUS[it.item_status];
      if (!status) continue;
      let price = money(it.price_info?.[0]?.current_price);
      let old = money(it.price_info?.[0]?.original_price);
      let stock = it.stock_info_v2?.summary_info?.total_available_stock;
      if (price === null && it.has_model && modelCalls < MAX_MODEL_CALLS) {
        modelCalls++;
        const m = await shopGet<Envelope & { response?: { model?: { price_info?: Price[]; stock_info_v2?: { summary_info?: { total_available_stock?: number } } }[] } }>(
          '/api/v2/product/get_model_list',
          token,
          shopId,
          { item_id: it.item_id },
        ).catch(() => null);
        const models = m?.response?.model ?? [];
        const cheapest = models
          .map((md) => md.price_info?.[0])
          .filter((p): p is Price => Boolean(money(p?.current_price)))
          .sort((a, b) => Number(a.current_price) - Number(b.current_price))[0];
        price = money(cheapest?.current_price);
        old = money(cheapest?.original_price);
        if (stock === undefined && models.length) stock = models.reduce((s, md) => s + (Number(md.stock_info_v2?.summary_info?.total_available_stock) || 0), 0);
      }
      rows.push({
        account_id: accountId,
        provider: SHOPEE_PROVIDER,
        external_id: String(it.item_id).slice(0, 40),
        title: String(it.item_name).slice(0, 300),
        price,
        old_price: old && price && old > price ? old : null,
        image_url: it.image?.image_url_list?.[0]?.replace(/^http:/, 'https:') ?? null,
        permalink: shopeeItemUrl(shopId, it.item_id),
        status,
        available_qty: Number.isFinite(stock) ? Number(stock) : null,
        sold_qty: sold.get(it.item_id) ?? null,
        synced_at: now,
      });
    }
    for (let i = 0; i < rows.length; i += 500) {
      const { error } = await db.from('seller_listings').upsert(rows.slice(i, i + 500), { onConflict: 'account_id,provider,external_id' });
      if (error) throw new Error(`Não deu para gravar os anúncios: ${error.message}`);
    }
    result.listings = rows.length;
    await db.from('seller_listings').delete().eq('account_id', accountId).eq('provider', SHOPEE_PROVIDER).lt('synced_at', now);

    // 2. Produtos que estão nas lojas acompanham o anúncio.
    const byId = new Map(rows.map((r) => [r.external_id as string, r]));
    const { data: prods } = await db
      .from('products')
      .select('id, external_id, image_url')
      .eq('account_id', accountId)
      .eq('channel', 'SHOPEE_LOJA')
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

    // 3. Pedidos dos últimos dias, em janelas de 15 dias.
    const end = Math.floor(Date.now() / 1000);
    const start = end - Math.min(Math.max(days, 1), 90) * 86_400;
    const sns: string[] = [];
    for (let to = end; to > start && sns.length < MAX_ORDERS; to -= WINDOW_DAYS * 86_400) {
      const from = Math.max(start, to - WINDOW_DAYS * 86_400);
      let cursor = '';
      for (let i = 0; i < 50 && sns.length < MAX_ORDERS; i++) {
        const page = await shopGet<Envelope & { response?: { order_list?: { order_sn: string }[]; more?: boolean; next_cursor?: string } }>(
          '/api/v2/order/get_order_list',
          token,
          shopId,
          {
            time_range_field: 'create_time',
            time_from: from,
            time_to: to,
            page_size: 100,
            cursor,
          },
        );
        sns.push(...(page.response?.order_list ?? []).map((o) => o.order_sn));
        if (!page.response?.more || !page.response.next_cursor) break;
        cursor = page.response.next_cursor;
      }
    }
    const upserts: Record<string, unknown>[] = [];
    const cancelled: string[] = [];
    const unique = Array.from(new Set(sns));
    for (let i = 0; i < unique.length; i += BATCH) {
      const d = await shopGet<Envelope & { response?: { order_list?: OrderDetail[] } }>('/api/v2/order/get_order_detail', token, shopId, {
        order_sn_list: unique.slice(i, i + BATCH).join(','),
        response_optional_fields: 'item_list,pay_time',
      });
      for (const o of d.response?.order_list ?? []) {
        for (const oi of o.item_list ?? []) {
          const externalId = `${o.order_sn}:${oi.item_id}`.slice(0, 120);
          if (o.order_status === 'CANCELLED') {
            cancelled.push(externalId);
            continue;
          }
          if (!PAID.has(o.order_status)) continue;
          const qty = Math.max(1, Number(oi.model_quantity_purchased) || 1);
          const unit = Number(oi.model_discounted_price || oi.model_original_price) || 0;
          upserts.push({
            account_id: accountId,
            channel: 'SHOPEE_LOJA',
            external_id: externalId,
            product_id: productByItem.get(String(oi.item_id)) ?? null,
            description: (qty > 1 ? `${oi.item_name} (${qty} un.)` : String(oi.item_name || 'Venda na Shopee')).slice(0, 300),
            amount: Math.round(unit * qty * 100) / 100,
            commission: null,
            status: 'COMPLETED',
            sold_at: new Date((o.pay_time || o.create_time) * 1000).toISOString(),
          });
        }
      }
    }
    for (let i = 0; i < upserts.length; i += 500) {
      const { error } = await db.from('sales').upsert(upserts.slice(i, i + 500), { onConflict: 'channel,external_id' });
      if (error) throw new Error(`Não deu para gravar as vendas: ${error.message}`);
      result.sales += Math.min(500, upserts.length - i);
    }
    if (cancelled.length) {
      const { count } = await db.from('sales').delete({ count: 'exact' }).eq('account_id', accountId).eq('channel', 'SHOPEE_LOJA').in('external_id', cancelled);
      result.removed = count ?? 0;
    }

    await db.from('seller_connections').update({ status: 'CONNECTED', last_sync_at: now, last_error: null }).eq('account_id', accountId).eq('provider', SHOPEE_PROVIDER);
  } catch (e) {
    result.error = e instanceof Error ? e.message : 'Falha ao sincronizar com a Shopee.';
    if (e instanceof ShopeeSellerError && (e.code === 'error_auth' || e.code === 'invalid_access_token' || e.status === 401 || e.status === 403))
      await markShopeeError(db, accountId, 'A Shopee recusou o acesso. Conecte de novo.');
    else
      await db
        .from('seller_connections')
        .update({ last_error: result.error.slice(0, 300) })
        .eq('account_id', accountId)
        .eq('provider', SHOPEE_PROVIDER);
  }
  return result;
}
