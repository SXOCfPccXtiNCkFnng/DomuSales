import { supabaseAdmin } from '@/lib/supabase';
import type { Account } from '@/lib/auth/session';
import { CHANNEL_IDS, type Channel } from '@/lib/channels';
import { DEMO_PRODUCTS, DEMO_STORES, isOwn, productsOf, type Product } from '@/lib/demo';
import { fillDays, fromKey, HISTORY, HISTORY_DAYS, isOwnChannel, serialize, type SerialDay } from '@/lib/metrics';
import { NO_IMAGE } from '@/lib/store/queries';

/*
 * Leituras das telas do painel. Sem banco (ou sem conta), devolvem os dados de exemplo;
 * com o banco ligado, os números de verdade da conta. As telas recebem tudo pronto.
 */

const asChannel = (c: string): Channel => (CHANNEL_IDS.includes(c as Channel) ? (c as Channel) : 'OUTRO');

/** Hoje no horário de Brasília, como data local (sem fuso). */
export function todayBR(): Date {
  return fromKey(new Intl.DateTimeFormat('en-CA', { timeZone: 'America/Sao_Paulo' }).format(new Date()));
}

/** Histórico diário por canal (180 dias), base do Painel, Vendas, Programas e Dicas. */
export async function getHistory(account: Account | null): Promise<SerialDay[]> {
  const db = supabaseAdmin();
  if (!db || !account) return serialize(HISTORY);
  const { data } = await db.rpc('painel_history', { p_account: account.id, p_days: HISTORY_DAYS });
  const rows = ((data ?? []) as { day: string; channel: string; clicks: number; sales: number; revenue: number; earnings: number }[]).map((r) => ({
    day: r.day,
    channel: asChannel(r.channel),
    t: { clicks: Number(r.clicks), sales: Number(r.sales), revenue: Number(r.revenue), earnings: Number(r.earnings) },
  }));
  return serialize(fillDays(todayBR(), HISTORY_DAYS, rows));
}

type ProductRow = {
  id: string;
  channel: string;
  title: string;
  price: number | null;
  old_price: number | null;
  image_url: string | null;
  affiliate_url: string | null;
  category: string | null;
  commission_pct: number | null;
  external_id: string | null;
  store_products: { stores: { slug: string; name: string } | null }[];
};

/** Produto do painel: o produto, os números de 7 dias e as lojas em que ele está. */
export type PanelProduct = Product & { stores: { slug: string; name: string }[] };

export async function getAccountProducts(account: Account | null): Promise<PanelProduct[]> {
  const db = supabaseAdmin();
  if (!db || !account) {
    return DEMO_PRODUCTS.map((p) => ({
      ...p,
      stores: DEMO_STORES.filter((s) => s.productIds.includes(p.id)).map((s) => ({ slug: s.slug, name: s.name })),
    }));
  }
  const [{ data: products }, { data: stats }] = await Promise.all([
    db
      .from('products')
      .select('id, channel, title, price, old_price, image_url, affiliate_url, category, commission_pct, external_id, store_products(stores(slug, name))')
      .eq('account_id', account.id)
      .order('created_at', { ascending: false })
      .limit(1000)
      .returns<ProductRow[]>(),
    db.rpc('product_stats', { p_account: account.id, p_days: 7 }),
  ]);
  const byId = new Map(((stats ?? []) as { product_id: string; clicks: number; sales: number }[]).map((s) => [s.product_id, s]));
  return (products ?? []).map((p) => ({
    id: p.id,
    title: p.title,
    price: Number(p.price ?? 0),
    oldPrice: p.old_price ? Number(p.old_price) : undefined,
    channel: asChannel(p.channel),
    category: p.category || 'Outros',
    commissionPct: Number(p.commission_pct ?? 0),
    image: p.image_url || NO_IMAGE,
    tint: '#EEF0F3',
    clicks7d: Number(byId.get(p.id)?.clicks ?? 0),
    sales7d: Number(byId.get(p.id)?.sales ?? 0),
    url: p.affiliate_url || '#',
    externalId: p.external_id ?? undefined,
    stores: (p.store_products ?? []).map((sp) => sp.stores).filter((s): s is { slug: string; name: string } => Boolean(s)),
  }));
}

/** Resumo de cada loja para "Minhas lojas" (números dos últimos 7 dias). */
export type StoreOverview = {
  slug: string;
  name: string;
  tagline: string;
  color: string;
  published: boolean;
  heroImage?: string;
  whatsapp?: string;
  thumbs: Product[];
  productCount: number;
  channels: Channel[];
  visits: number;
  clicks: number;
  sales: number;
  demo?: boolean;
};

type StoreRow = {
  id: string;
  slug: string;
  name: string;
  tagline: string | null;
  color: string;
  published: boolean;
  hero_image_url: string | null;
  whatsapp: string | null;
  store_products: { position: number; products: { id: string; channel: string; title: string; image_url: string | null; price: number | null } | null }[];
};

export async function getStoresOverview(account: Account | null): Promise<StoreOverview[]> {
  const db = supabaseAdmin();
  if (!db || !account) {
    return DEMO_STORES.map((s) => {
      const products = productsOf(s);
      const clicks = products.reduce((n, p) => n + p.clicks7d, 0);
      return {
        slug: s.slug,
        name: s.name,
        tagline: s.tagline,
        color: s.color,
        published: s.published,
        heroImage: s.heroImage,
        whatsapp: s.whatsapp,
        thumbs: products.slice(0, 4),
        productCount: products.length,
        channels: Array.from(new Set(products.map((p) => p.channel))),
        visits: Math.round(clicks * 2.4),
        clicks,
        sales: products.reduce((n, p) => n + p.sales7d, 0),
        demo: true,
      };
    });
  }
  const [{ data: stores }, { data: stats }] = await Promise.all([
    db
      .from('stores')
      .select('id, slug, name, tagline, color, published, hero_image_url, whatsapp, store_products(position, products(id, channel, title, image_url, price))')
      .eq('account_id', account.id)
      .order('created_at', { ascending: true })
      .returns<StoreRow[]>(),
    db.rpc('store_stats', { p_account: account.id, p_days: 7 }),
  ]);
  const byId = new Map(((stats ?? []) as { store_id: string; visits: number; clicks: number; sales: number }[]).map((s) => [s.store_id, s]));
  return (stores ?? []).map((s) => {
    const items = (s.store_products ?? [])
      .sort((a, b) => a.position - b.position)
      .map((sp) => sp.products)
      .filter((p): p is NonNullable<typeof p> => Boolean(p));
    const st = byId.get(s.id);
    return {
      slug: s.slug,
      name: s.name,
      tagline: s.tagline ?? '',
      color: s.color,
      published: s.published,
      heroImage: s.hero_image_url ?? undefined,
      whatsapp: s.whatsapp ?? undefined,
      thumbs: items.slice(0, 4).map((p) => ({
        id: p.id,
        title: p.title,
        price: Number(p.price ?? 0),
        channel: asChannel(p.channel),
        category: '',
        commissionPct: 0,
        image: p.image_url || NO_IMAGE,
        tint: '#EEF0F3',
        clicks7d: 0,
        sales7d: 0,
        url: '#',
      })),
      productCount: items.length,
      channels: Array.from(new Set(items.map((p) => asChannel(p.channel)))),
      visits: Number(st?.visits ?? 0),
      clicks: Number(st?.clicks ?? 0),
      sales: Number(st?.sales ?? 0),
    };
  });
}

/** Venda da lista "Últimas vendas". `manual`: lançada pela pessoa (pode apagar). */
export type SaleItem = { id: string; title: string; image?: Product; channel: Channel; value: number; earnings: number; when: string; manual: boolean };

/** "agora", "há 12 min", "há 3 h", "ontem, 21:14", "sáb, 18:20" ou "08/12". Horário de Brasília. */
export function relativeWhen(iso: string, now = new Date()): string {
  const t = new Date(iso);
  const min = Math.floor((now.getTime() - t.getTime()) / 60000);
  if (min < 1) return 'agora';
  if (min < 60) return `há ${min} min`;
  if (min < 6 * 60) return `há ${Math.floor(min / 60)} h`;
  const parts = Object.fromEntries(
    new Intl.DateTimeFormat('pt-BR', { timeZone: 'America/Sao_Paulo', day: '2-digit', month: '2-digit', hour: '2-digit', minute: '2-digit', weekday: 'short' })
      .formatToParts(t)
      .map((p) => [p.type, p.value]),
  );
  const hm = `${parts.hour}:${parts.minute}`;
  const days = Math.round((todayBR().getTime() - fromKey(new Intl.DateTimeFormat('en-CA', { timeZone: 'America/Sao_Paulo' }).format(t)).getTime()) / 864e5);
  if (days === 0) return `hoje, ${hm}`;
  if (days === 1) return `ontem, ${hm}`;
  if (days < 7) return `${String(parts.weekday).replace('.', '').toLowerCase()}, ${hm}`;
  return `${parts.day}/${parts.month}`;
}

/** Últimas vendas da demonstração (fixas). */
const DEMO_RECENT: [string, number, string][] = [
  ['p3', 12, 'há 12 min'],
  ['p1', 1, 'há 40 min'],
  ['p8', 2, 'há 1 h'],
  ['p12', 1, 'há 2 h'],
  ['p9', 1, 'há 3 h'],
  ['p5', 2, 'há 5 h'],
  ['p4', 1, 'ontem, 21:14'],
  ['p6', 1, 'ontem, 19:02'],
  ['p11', 3, 'ontem, 15:47'],
  ['p10', 1, 'ontem, 11:30'],
  ['p2', 1, 'sáb, 18:20'],
  ['p7', 1, 'sáb, 10:05'],
];

type SaleRow = {
  id: string;
  channel: string;
  description: string | null;
  amount: number;
  commission: number | null;
  external_id: string | null;
  sold_at: string;
  products: { id: string; title: string; image_url: string | null; channel: string; price: number | null } | null;
};

export async function getRecentSales(account: Account | null, limit = 40): Promise<SaleItem[]> {
  const db = supabaseAdmin();
  if (!db || !account) {
    return DEMO_RECENT.map(([id, qty, when], i) => {
      const p = DEMO_PRODUCTS.find((x) => x.id === id)!;
      const value = p.price * qty;
      return {
        id: `v${i}`,
        title: qty > 1 ? `${qty}× ${p.title}` : p.title,
        image: p,
        channel: p.channel,
        value,
        earnings: isOwn(p) ? value : (value * p.commissionPct) / 100,
        when,
        manual: false,
      };
    });
  }
  const { data } = await db
    .from('sales')
    .select('id, channel, description, amount, commission, external_id, sold_at, products(id, title, image_url, channel, price)')
    .eq('account_id', account.id)
    .order('sold_at', { ascending: false })
    .limit(limit)
    .returns<SaleRow[]>();
  const now = new Date();
  return (data ?? []).map((s) => {
    const channel = asChannel(s.channel);
    const own = isOwnChannel(channel);
    const value = Number(s.amount);
    const p = s.products;
    return {
      id: s.id,
      title: s.description || p?.title || 'Venda',
      image: p
        ? {
            id: p.id,
            title: p.title,
            price: Number(p.price ?? 0),
            channel: asChannel(p.channel),
            category: '',
            commissionPct: 0,
            image: p.image_url || NO_IMAGE,
            tint: '#EEF0F3',
            clicks7d: 0,
            sales7d: 0,
            url: '#',
          }
        : undefined,
      channel,
      value,
      earnings: own ? value : Number(s.commission ?? 0),
      when: relativeWhen(s.sold_at, now),
      // Vendas que vieram das integrações têm external_id e não se apagam à mão.
      manual: !s.external_id,
    };
  });
}

/** Programas de afiliados ligados e o ID de afiliado de cada um. */
export const DEMO_ACTIVE_PROGRAMS = ['SHOPEE', 'MERCADO_LIVRE', 'AMAZON', 'MAGALU', 'SHEIN', 'TIKTOK_SHOP', 'HOTMART'];

export type ProgramConnection = { status: 'LINK' | 'CONNECTED' | 'ERROR'; lastSync: string | null };

export async function getPrograms(account: Account | null): Promise<{
  active: string[];
  tags: Record<string, string>;
  connections: Record<string, ProgramConnection>;
}> {
  const db = supabaseAdmin();
  if (!db || !account) {
    return {
      active: DEMO_ACTIVE_PROGRAMS,
      tags: {},
      connections: { SHOPEE: { status: 'LINK', lastSync: null } },
    };
  }
  const { data } = await db
    .from('affiliate_accounts')
    .select('channel, affiliate_tag, sync_status, last_sync_at, credentials')
    .eq('account_id', account.id)
    .returns<{ channel: string; affiliate_tag: string | null; sync_status: string; last_sync_at: string | null; credentials: string | null }[]>();
  const connections: Record<string, ProgramConnection> = {};
  for (const r of data ?? []) {
    const status = (r.sync_status === 'CONNECTED' && r.credentials ? 'CONNECTED' : r.sync_status === 'ERROR' ? 'ERROR' : 'LINK') as ProgramConnection['status'];
    connections[r.channel] = { status, lastSync: r.last_sync_at };
  }
  return {
    active: (data ?? []).map((r) => r.channel),
    tags: Object.fromEntries((data ?? []).filter((r) => r.affiliate_tag).map((r) => [r.channel, r.affiliate_tag as string])),
    connections,
  };
}
