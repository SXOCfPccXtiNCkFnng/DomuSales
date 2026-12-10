/** Tipos da tela "Loja no Google" (valem no navegador e no servidor). */

export type Strategy = 'mobile' | 'desktop';
export type Rating = 'good' | 'average' | 'poor' | null;

export type PsMetric = { value: string; score: number | null };
export type PsIssue = { id: string; title: string; detail?: string; weight: number };

export type PageSpeedResult = {
  strategy: Strategy;
  url: string;
  fetchedAt: string;
  /** 0 a 100, como no pagespeed.web.dev. */
  scores: { performance: number | null; accessibility: number | null; bestPractices: number | null; seo: number | null };
  /** Teste do Google (laboratório). */
  metrics: { lcp: PsMetric | null; fcp: PsMetric | null; tbt: PsMetric | null; cls: PsMetric | null; si: PsMetric | null };
  /** Visitantes reais no Chrome (só quando a página tem visitas suficientes). */
  field: {
    rating: Rating;
    lcp: { ms: number; rating: Rating } | null;
    inp: { ms: number; rating: Rating } | null;
    cls: { value: number; rating: Rating } | null;
  } | null;
  issues: { performance: PsIssue[]; seo: PsIssue[]; accessibility: PsIssue[] };
};

export type PageSpeedPair = { mobile: PageSpeedResult | null; desktop: PageSpeedResult | null };

export type SearchRow = { key: string; clicks: number; impressions: number; ctr: number; position: number };
export type SearchTotals = { clicks: number; impressions: number; ctr: number; position: number };

export type SearchData = {
  start: string;
  end: string;
  totals: SearchTotals;
  previous: SearchTotals;
  queries: SearchRow[];
  pages: SearchRow[];
  /** Cliques e aparições por dia, para o gráfico. */
  daily: { date: string; clicks: number; impressions: number }[];
};

/** Fatos da loja para as dicas (tirados do que está salvo). */
export type StoreFacts = {
  slug: string;
  name: string;
  published: boolean;
  productCount: number;
  noPhoto: number;
  noDescription: number;
  noCategory: number;
  shortTitles: number;
  longTitles: number;
  hasHeadline: boolean;
  hasAbout: boolean;
  hasTagline: boolean;
  uploadedHero: boolean;
  /** A IA escreve as descrições sozinha ao salvar a loja. */
  aiDescriptions: boolean;
};

/** Resposta da tela: classificação do Google (0-49 ruim, 50-89 médio, 90-100 bom). */
export const scoreRating = (n: number | null): Rating => (n === null ? null : n >= 90 ? 'good' : n >= 50 ? 'average' : 'poor');
