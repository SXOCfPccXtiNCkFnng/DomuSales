import 'server-only';
import type { Account } from '@/lib/auth/session';
import { supabaseAdmin } from '@/lib/supabase';
import { planById } from '@/lib/plans';
import { productPath, SITE_URL } from '@/lib/seo';
import { clickHref } from '@/lib/track';
import { metaConfig, panelEnabled, panelFetch } from './client';
import { whatsappAllowed } from './access';
import type { CampaignRow, CampaignsState, CampaignTemplate, ProductOption } from './campaigns';

const absolute = (u: string | null) => (!u ? null : u.startsWith('http') ? u : `${SITE_URL}${u}`);
/** A Meta só aceita JPG ou PNG no topo da mensagem. */
const metaImage = (u: string | null) => (u && /^https:\/\//.test(u) && !/\.(webp|svg|gif)(\?|$)/i.test(u) ? u : null);

type ProductRow = {
  id: string;
  title: string;
  price: number | string | null;
  image_url: string | null;
  channel: string;
  store_products: { stores: { slug: string; published: boolean } | null }[] | null;
};

/** Produtos das lojas no ar, para preencher a mensagem com um clique. */
async function productOptions(accountId: string): Promise<{ products: ProductOption[]; storeUrl: string | null }> {
  const db = supabaseAdmin();
  if (!db) return { products: [], storeUrl: null };
  const [{ data: rows }, { data: store }] = await Promise.all([
    db
      .from('products')
      .select('id, title, price, image_url, channel, store_products(stores(slug, published))')
      .eq('account_id', accountId)
      .order('created_at', { ascending: false })
      .limit(300)
      .returns<ProductRow[]>(),
    db.from('stores').select('slug').eq('account_id', accountId).eq('published', true).order('created_at').limit(1).maybeSingle<{ slug: string }>(),
  ]);
  const products = (rows ?? []).flatMap((p) => {
    const s = (p.store_products ?? []).map((x) => x.stores).find((x) => x?.published);
    if (!s) return [];
    const own = p.channel === 'ESTOQUE_PROPRIO';
    return [
      {
        id: p.id,
        title: p.title,
        price: Number(p.price ?? 0),
        link: own ? `${SITE_URL}${productPath(s, p)}` : `${SITE_URL}${clickHref(p.id, s.slug, 'whatsapp')}`,
        image: metaImage(absolute(p.image_url)),
      },
    ];
  });
  return { products, storeUrl: store ? `${SITE_URL}/${store.slug}` : null };
}

export async function getCampaignsState(account: Account | null): Promise<CampaignsState> {
  const base: CampaignsState = {
    allowed: false,
    configured: panelEnabled() && Boolean(metaConfig()),
    connected: false,
    templates: [],
    contacts: 0,
    campaigns: [],
    usedThisMonth: 0,
    monthlyLimit: planById(account?.plan ?? 'ESSENCIAL').whatsappMessages,
    products: [],
    storeUrl: null,
  };
  if (!account) return base;
  const [access, options] = await Promise.all([whatsappAllowed(account.id), productOptions(account.id)]);
  const state = { ...base, allowed: access.allowed || (!supabaseAdmin() && account.plan === 'PRO'), ...options };
  if (!state.configured) return state;
  const res = await panelFetch<{ connected: boolean; templates: CampaignTemplate[]; contacts: number; campaigns: CampaignRow[]; usedThisMonth: number }>(
    `/api/internal/sales/campaigns?account=${encodeURIComponent(account.id)}`,
    { timeoutMs: 8000 },
  );
  if (!res.ok) return { ...state, error: res.error };
  return { ...state, connected: res.connected, templates: res.templates, contacts: res.contacts, campaigns: res.campaigns, usedThisMonth: res.usedThisMonth };
}
