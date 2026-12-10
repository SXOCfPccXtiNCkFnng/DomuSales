import 'server-only';
import type { SupabaseClient } from '@supabase/supabase-js';
import type { Product, Store } from '@/lib/demo';
import { NO_IMAGE } from '@/lib/store/queries';
import { absolute, storePath } from '@/lib/seo';
import { aiEnabled } from '@/lib/ai/store-ai';
import { runPageSpeed } from './pagespeed';
import type { PageSpeedPair, PageSpeedResult, SearchData, StoreFacts, Strategy } from './types';

/** Quanto tempo uma nota medida vale antes de a tela medir de novo sozinha. */
export const PS_STALE_DAYS = 7;
/** Intervalo mínimo entre duas medições da mesma loja (botão "Medir de novo"). */
export const PS_MIN_MINUTES = 15;

export function storeFacts(store: Store, products: Product[]): StoreFacts {
  const title = (p: Product) => p.title.trim();
  return {
    slug: store.slug,
    name: store.name,
    published: store.published,
    productCount: products.length,
    noPhoto: products.filter((p) => !p.image || p.image === NO_IMAGE).length,
    noDescription: products.filter((p) => !p.description).length,
    noCategory: products.filter((p) => !p.category || p.category === 'Outros').length,
    shortTitles: products.filter((p) => title(p).length < 18).length,
    longTitles: products.filter((p) => title(p).length > 110).length,
    hasHeadline: Boolean(store.headline?.trim()),
    hasAbout: Boolean(store.about?.trim()),
    hasTagline: Boolean(store.tagline?.trim()),
    // Foto enviada pela pessoa (as da biblioteca /fundos/ já são leves).
    uploadedHero: Boolean(store.heroImage && !store.heroImage.startsWith('/fundos/')),
    aiDescriptions: aiEnabled(),
  };
}

export const storeUrl = (slug: string) => absolute(storePath({ slug }));

/* ---------- Nota guardada ---------- */

// Sem a migração 0019, guarda na memória do servidor (some quando ele reinicia).
const memory = new Map<string, PageSpeedPair>();

export async function getSavedPageSpeed(db: SupabaseClient, storeId: string): Promise<PageSpeedPair | null> {
  const { data, error } = await db.from('store_pagespeed').select('strategy, result').eq('store_id', storeId);
  if (error) return memory.get(storeId) ?? null;
  if (!data?.length) return null;
  const pair: PageSpeedPair = { mobile: null, desktop: null };
  for (const r of data as { strategy: Strategy; result: PageSpeedResult }[]) pair[r.strategy] = r.result;
  return pair;
}

/** Mede no celular e no computador ao mesmo tempo e guarda. */
export async function measurePageSpeed(db: SupabaseClient, storeId: string, slug: string): Promise<PageSpeedPair> {
  const url = storeUrl(slug);
  const [mobile, desktop] = await Promise.allSettled([runPageSpeed(url, 'mobile'), runPageSpeed(url, 'desktop')]);
  if (mobile.status === 'rejected' && desktop.status === 'rejected') throw mobile.reason;
  const old = (await getSavedPageSpeed(db, storeId)) ?? { mobile: null, desktop: null };
  const pair: PageSpeedPair = {
    mobile: mobile.status === 'fulfilled' ? mobile.value : old.mobile,
    desktop: desktop.status === 'fulfilled' ? desktop.value : old.desktop,
  };
  const rows = [mobile, desktop]
    .filter((r): r is PromiseFulfilledResult<PageSpeedResult> => r.status === 'fulfilled')
    .map((r) => ({
      store_id: storeId,
      strategy: r.value.strategy,
      result: r.value,
      fetched_at: r.value.fetchedAt,
    }));
  const { error } = await db.from('store_pagespeed').upsert(rows, { onConflict: 'store_id,strategy' });
  if (error) memory.set(storeId, pair);
  return pair;
}

/* ---------- Demonstração ---------- */

const demoResult = (strategy: Strategy, slug: string): PageSpeedResult => {
  const m = strategy === 'mobile';
  return {
    strategy,
    url: storeUrl(slug),
    fetchedAt: new Date(Date.now() - 3 * 3600_000).toISOString(),
    scores: { performance: m ? 78 : 96, accessibility: 94, bestPractices: 100, seo: 100 },
    metrics: {
      lcp: { value: m ? '3,1 s' : '1,0 s', score: m ? 75 : 98 },
      fcp: { value: m ? '1,6 s' : '0,4 s', score: m ? 93 : 100 },
      tbt: { value: m ? '180 ms' : '20 ms', score: m ? 91 : 100 },
      cls: { value: '0,02', score: 100 },
      si: { value: m ? '2,9 s' : '1,1 s', score: m ? 88 : 99 },
    },
    field: null,
    issues: {
      performance: m ? [{ id: 'lcp', title: 'Reduza o tempo da maior imagem da tela', detail: 'Economia estimada de 0,8 s', weight: 1 }] : [],
      seo: [],
      accessibility: [{ id: 'contrast', title: 'As cores de fundo e de primeiro plano não têm uma taxa de contraste suficiente.', weight: 1 }],
    },
  };
};

export const demoPageSpeed = (slug: string): PageSpeedPair => ({ mobile: demoResult('mobile', slug), desktop: demoResult('desktop', slug) });

export function demoSearch(): SearchData {
  const daily = Array.from({ length: 28 }, (_, i) => {
    const d = new Date();
    d.setUTCDate(d.getUTCDate() - 30 + i);
    const wave = 1 + Math.sin(i / 3) * 0.35 + i / 40;
    return { date: d.toISOString().slice(0, 10), clicks: Math.round(4 * wave), impressions: Math.round(95 * wave) };
  });
  const clicks = daily.reduce((n, d) => n + d.clicks, 0);
  const impressions = daily.reduce((n, d) => n + d.impressions, 0);
  return {
    start: daily[0].date,
    end: daily[daily.length - 1].date,
    totals: { clicks, impressions, ctr: clicks / impressions, position: 14.2 },
    previous: { clicks: Math.round(clicks * 0.8), impressions: Math.round(impressions * 0.85), ctr: 0.04, position: 17.8 },
    queries: [
      { key: 'fone de ouvido sem fio barato', clicks: 21, impressions: 640, ctr: 0.033, position: 9.4 },
      { key: 'luminária de mesa led', clicks: 14, impressions: 410, ctr: 0.034, position: 11.2 },
      { key: 'achadinhos shopee casa', clicks: 12, impressions: 380, ctr: 0.032, position: 8.1 },
      { key: 'organizador de gaveta', clicks: 6, impressions: 290, ctr: 0.021, position: 15.6 },
      { key: 'garrafa térmica 1 litro', clicks: 4, impressions: 210, ctr: 0.019, position: 18.3 },
    ],
    pages: [
      { key: '/achadinhos-da-ana', clicks: 38, impressions: 1180, ctr: 0.032, position: 10.5 },
      { key: '/achadinhos-da-ana/p/p1-fone-de-ouvido-sem-fio-over-ear', clicks: 22, impressions: 700, ctr: 0.031, position: 9.8 },
      { key: '/achadinhos-da-ana/p/p2-luminaria-de-mesa-led', clicks: 15, impressions: 450, ctr: 0.033, position: 11.9 },
    ],
    daily,
  };
}
