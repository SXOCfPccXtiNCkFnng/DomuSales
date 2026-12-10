import type { Metadata } from 'next';
import GoogleView from '@/components/painel/GoogleView';
import { currentAccount } from '@/lib/auth/session';
import { supabaseAdmin } from '@/lib/supabase';
import { getStoresOverview } from '@/lib/painel/queries';
import { getPublicStore } from '@/lib/store/queries';
import { pagespeedEnabled } from '@/lib/google/pagespeed';
import { getSearchData, searchConsoleEnabled } from '@/lib/google/search-console';
import { demoPageSpeed, demoSearch, getSavedPageSpeed, storeFacts, storeUrl } from '@/lib/google/queries';

export const metadata: Metadata = { title: 'Loja no Google · Domu Sales' };
// A medição do Google (botão "Medir de novo") leva até uns 40 s.
export const maxDuration = 90;

/** Nota do Google e buscas de cada loja da conta, separadas por loja (?loja=<endereço>). */
export default async function GooglePage({ searchParams }: { searchParams: Promise<{ loja?: string }> }) {
  const account = await currentAccount();
  const db = supabaseAdmin();
  const demo = !account || !db;
  const stores = await getStoresOverview(account);
  const sp = await searchParams;
  const selected = stores.find((s) => s.slug === sp.loja) ?? stores[0];
  const list = stores.map((s) => ({ slug: s.slug, name: s.name, color: s.color, published: s.published }));

  if (!selected) return <GoogleView stores={[]} store={null} demo={demo} />;

  const pub = await getPublicStore(selected.slug);
  const facts = pub ? storeFacts(pub.store, pub.products) : null;

  if (demo) {
    return (
      <GoogleView
        key={selected.slug}
        stores={list}
        store={{ slug: selected.slug, name: selected.name, url: storeUrl(selected.slug), published: selected.published }}
        demo
        facts={facts}
        pagespeed={demoPageSpeed(selected.slug)}
        psEnabled
        search={{ ok: true, data: demoSearch() }}
      />
    );
  }

  const { data: row } = await db.from('stores').select('id').eq('account_id', account.id).eq('slug', selected.slug).maybeSingle<{ id: string }>();
  const [pagespeed, search] = await Promise.all([
    row ? getSavedPageSpeed(db, row.id) : Promise.resolve(null),
    selected.published && searchConsoleEnabled() ? getSearchData(selected.slug) : Promise.resolve(null),
  ]);

  return (
    <GoogleView
      key={selected.slug}
      stores={list}
      store={{ slug: selected.slug, name: selected.name, url: storeUrl(selected.slug), published: selected.published }}
      demo={false}
      facts={facts}
      pagespeed={pagespeed}
      psEnabled={pagespeedEnabled()}
      search={search}
    />
  );
}
