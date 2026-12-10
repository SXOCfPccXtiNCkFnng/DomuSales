import 'server-only';
import type { Account } from '@/lib/auth/session';
import { supabaseAdmin } from '@/lib/supabase';
import { ML_PROVIDER, mlSellerConfigured } from './seller';

/** Anúncio da loja do vendedor no ML, com as lojas da Domu em que ele já está. */
export type MlListing = {
  id: string;
  title: string;
  price: number;
  oldPrice: number | null;
  image: string | null;
  permalink: string;
  status: string;
  available: number | null;
  sold: number | null;
  stores: { slug: string; name: string }[];
};

export type MlSellerState = {
  /** App do ML e chave de cifra configurados no servidor. */
  configured: boolean;
  connected: boolean;
  failed: boolean;
  nickname: string | null;
  lastSync: string | null;
  error: string | null;
  listings: MlListing[];
};

const EMPTY: MlSellerState = { configured: false, connected: false, failed: false, nickname: null, lastSync: null, error: null, listings: [] };

export async function getMlSellerState(account: Account | null): Promise<MlSellerState> {
  const db = supabaseAdmin();
  if (!db || !account) return EMPTY;
  const base = { ...EMPTY, configured: mlSellerConfigured() };
  const { data: conn } = await db
    .from('seller_connections')
    .select('nickname, status, last_sync_at, last_error')
    .eq('account_id', account.id)
    .eq('provider', ML_PROVIDER)
    .maybeSingle<{ nickname: string | null; status: string; last_sync_at: string | null; last_error: string | null }>();
  if (!conn) return base;
  const [{ data: rows }, { data: placed }] = await Promise.all([
    db
      .from('seller_listings')
      .select('external_id, title, price, old_price, image_url, permalink, status, available_qty, sold_qty')
      .eq('account_id', account.id)
      .eq('provider', ML_PROVIDER)
      .order('sold_qty', { ascending: false, nullsFirst: false })
      .limit(5000)
      .returns<
        {
          external_id: string;
          title: string;
          price: number | null;
          old_price: number | null;
          image_url: string | null;
          permalink: string;
          status: string;
          available_qty: number | null;
          sold_qty: number | null;
        }[]
      >(),
    db
      .from('products')
      .select('external_id, store_products(stores(slug, name))')
      .eq('account_id', account.id)
      .eq('channel', 'ML_LOJA')
      .returns<{ external_id: string | null; store_products: { stores: { slug: string; name: string } | null }[] }[]>(),
  ]);
  const storesOf = new Map<string, { slug: string; name: string }[]>();
  for (const p of placed ?? []) {
    if (!p.external_id) continue;
    const list = storesOf.get(p.external_id) ?? [];
    for (const sp of p.store_products ?? []) if (sp.stores && !list.some((s) => s.slug === sp.stores!.slug)) list.push(sp.stores);
    storesOf.set(p.external_id, list);
  }
  return {
    ...base,
    connected: conn.status === 'CONNECTED',
    failed: conn.status === 'ERROR',
    nickname: conn.nickname,
    lastSync: conn.last_sync_at,
    error: conn.last_error,
    listings: (rows ?? []).map((r) => ({
      id: r.external_id,
      title: r.title,
      price: Number(r.price ?? 0),
      oldPrice: r.old_price ? Number(r.old_price) : null,
      image: r.image_url,
      permalink: r.permalink,
      status: r.status,
      available: r.available_qty,
      sold: r.sold_qty,
      stores: storesOf.get(r.external_id) ?? [],
    })),
  };
}
