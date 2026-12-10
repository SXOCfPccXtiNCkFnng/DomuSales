import 'server-only';
import type { Strategy, PageSpeedResult, PsIssue, PsMetric } from './types';

/**
 * Nota do Google para a página de uma loja: API oficial do PageSpeed Insights
 * (a mesma nota de pagespeed.web.dev). Chave grátis do Google Cloud em PAGESPEED_API_KEY.
 * Cada medição leva de 10 a 40 s; o resultado fica guardado na tabela store_pagespeed.
 */

const API = 'https://www.googleapis.com/pagespeedonline/v5/runPagespeed';

export const pagespeedEnabled = () => Boolean(process.env.PAGESPEED_API_KEY);

type LhAudit = {
  id: string;
  title?: string;
  score: number | null;
  scoreDisplayMode?: string;
  displayValue?: string;
  numericValue?: number;
  details?: { type?: string; overallSavingsMs?: number };
  metricSavings?: Record<string, number>;
};
type LhCategory = { score: number | null; auditRefs?: { id: string; weight: number; group?: string }[] };
type FieldMetric = { percentile?: number; category?: string };
type PsiResponse = {
  lighthouseResult?: { categories?: Record<string, LhCategory>; audits?: Record<string, LhAudit>; finalUrl?: string };
  loadingExperience?: { id?: string; origin_fallback?: boolean; overall_category?: string; metrics?: Record<string, FieldMetric> };
  error?: { message?: string; code?: number };
};

const pct = (s: number | null | undefined) => (typeof s === 'number' ? Math.round(s * 100) : null);

function metric(a: LhAudit | undefined): PsMetric | null {
  if (!a) return null;
  return { value: a.displayValue ?? '', score: pct(a.score) };
}

const fieldRating = (c?: string): 'good' | 'average' | 'poor' | null => (c === 'FAST' ? 'good' : c === 'AVERAGE' ? 'average' : c === 'SLOW' ? 'poor' : null);

/** Itens que o Google marcou como problema numa categoria (nota abaixo de 90), do mais pesado para o mais leve. */
function issues(cat: LhCategory | undefined, audits: Record<string, LhAudit>, perf: boolean): PsIssue[] {
  if (!cat?.auditRefs) return [];
  const out: PsIssue[] = [];
  for (const ref of cat.auditRefs) {
    if (ref.group === 'metrics') continue;
    const a = audits[ref.id];
    if (!a || a.score === null || a.score >= 0.9) continue;
    if (a.scoreDisplayMode && !['binary', 'numeric', 'metricSavings'].includes(a.scoreDisplayMode)) continue;
    const savings = a.details?.overallSavingsMs ?? a.metricSavings?.LCP ?? a.metricSavings?.FCP ?? 0;
    if (perf && !ref.weight && savings < 100) continue;
    out.push({ id: a.id, title: (a.title ?? a.id).replace(/`/g, ''), detail: a.displayValue || undefined, weight: ref.weight + savings / 1000 });
  }
  return out.sort((x, y) => y.weight - x.weight).slice(0, 8);
}

export class PageSpeedError extends Error {}

export async function runPageSpeed(url: string, strategy: Strategy): Promise<PageSpeedResult> {
  const key = process.env.PAGESPEED_API_KEY;
  if (!key) throw new PageSpeedError('Falta a chave do Google (PAGESPEED_API_KEY).');
  const qs = new URLSearchParams({ url, strategy, locale: 'pt_BR', key });
  for (const c of ['performance', 'accessibility', 'best-practices', 'seo']) qs.append('category', c);
  const res = await fetch(`${API}?${qs}`, { cache: 'no-store', signal: AbortSignal.timeout(75_000) });
  const data = (await res.json().catch(() => ({}))) as PsiResponse;
  if (!res.ok || !data.lighthouseResult) {
    console.error('[pagespeed]', res.status, data.error?.message);
    if (res.status === 429) throw new PageSpeedError('O Google pediu para esperar um pouco. Tente de novo em alguns minutos.');
    if (res.status === 403) throw new PageSpeedError('A chave do Google não tem a API do PageSpeed ligada.');
    throw new PageSpeedError('O Google não conseguiu abrir a loja agora. Tente de novo em alguns minutos.');
  }
  const { categories = {}, audits = {} } = data.lighthouseResult;
  const le = data.loadingExperience;
  // origin_fallback: o Google não tem visitas suficientes desta página e mandaria os números do site inteiro
  // (todas as lojas juntas). Isso não diz nada sobre esta loja, então fica de fora.
  const hasField = Boolean(le?.metrics && !le.origin_fallback && le.overall_category);
  const fm = le?.metrics ?? {};
  const field = hasField
    ? {
        rating: fieldRating(le!.overall_category),
        lcp:
          fm.LARGEST_CONTENTFUL_PAINT_MS?.percentile != null
            ? { ms: fm.LARGEST_CONTENTFUL_PAINT_MS.percentile, rating: fieldRating(fm.LARGEST_CONTENTFUL_PAINT_MS.category) }
            : null,
        inp: fm.INTERACTION_TO_NEXT_PAINT?.percentile != null ? { ms: fm.INTERACTION_TO_NEXT_PAINT.percentile, rating: fieldRating(fm.INTERACTION_TO_NEXT_PAINT.category) } : null,
        cls:
          fm.CUMULATIVE_LAYOUT_SHIFT_SCORE?.percentile != null
            ? { value: fm.CUMULATIVE_LAYOUT_SHIFT_SCORE.percentile / 100, rating: fieldRating(fm.CUMULATIVE_LAYOUT_SHIFT_SCORE.category) }
            : null,
      }
    : null;

  return {
    strategy,
    url,
    fetchedAt: new Date().toISOString(),
    scores: {
      performance: pct(categories.performance?.score),
      accessibility: pct(categories.accessibility?.score),
      bestPractices: pct(categories['best-practices']?.score),
      seo: pct(categories.seo?.score),
    },
    metrics: {
      lcp: metric(audits['largest-contentful-paint']),
      fcp: metric(audits['first-contentful-paint']),
      tbt: metric(audits['total-blocking-time']),
      cls: metric(audits['cumulative-layout-shift']),
      si: metric(audits['speed-index']),
    },
    field,
    issues: {
      performance: issues(categories.performance, audits, true),
      seo: issues(categories.seo, audits, false),
      accessibility: issues(categories.accessibility, audits, false),
    },
  };
}
