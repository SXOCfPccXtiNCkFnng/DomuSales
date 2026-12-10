'use client';

import { useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import { AlertTriangle, CheckCircle2, ChevronDown, ExternalLink, Lightbulb, Monitor, RefreshCw, Smartphone } from 'lucide-react';
import { PageHeader, PanelTitle, Delta } from './ui';
import { BusyStatus } from './BusyStatus';
import { googleTips, type GoogleTip } from '@/lib/google/tips';
import { scoreRating, type PageSpeedPair, type PageSpeedResult, type Rating, type SearchData, type StoreFacts, type Strategy } from '@/lib/google/types';

type StoreTab = { slug: string; name: string; color: string; published: boolean };

const STALE_MS = 7 * 24 * 3600_000;

const RATING: Record<Exclude<Rating, null>, { label: string; ring: string; text: string; dot: string }> = {
  good: { label: 'Bom', ring: 'stroke-emerald-600', text: 'text-emerald-700', dot: 'bg-emerald-600' },
  average: { label: 'Dá para melhorar', ring: 'stroke-amber-500', text: 'text-amber-700', dot: 'bg-amber-500' },
  poor: { label: 'Ruim', ring: 'stroke-red-600', text: 'text-red-700', dot: 'bg-red-600' },
};

const SCORES: { key: keyof PageSpeedResult['scores']; label: string; hint: string }[] = [
  { key: 'performance', label: 'Velocidade', hint: 'Quanto a loja demora para abrir e responder.' },
  { key: 'seo', label: 'Pronta para o Google', hint: 'Título, descrição e dados dos produtos no lugar (SEO).' },
  { key: 'accessibility', label: 'Fácil de usar', hint: 'Textos legíveis e botões fáceis de tocar, para todo mundo.' },
  { key: 'bestPractices', label: 'Segurança e boas práticas', hint: 'Site seguro, sem erros no navegador.' },
];

const METRICS: { key: keyof PageSpeedResult['metrics']; label: string }[] = [
  { key: 'fcp', label: 'Primeira coisa aparece' },
  { key: 'lcp', label: 'Maior imagem aparece' },
  { key: 'si', label: 'Página preenchida' },
  { key: 'tbt', label: 'Tempo travada' },
  { key: 'cls', label: 'Pulos na tela' },
];

const int = (n: number) => Math.round(n).toLocaleString('pt-BR');
const pctTxt = (n: number) => `${(n * 100).toLocaleString('pt-BR', { maximumFractionDigits: 1 })}%`;
const when = (iso: string) => new Date(iso).toLocaleString('pt-BR', { day: '2-digit', month: '2-digit', hour: '2-digit', minute: '2-digit' });
const dayLabel = (iso: string) => iso.split('-').reverse().slice(0, 2).join('/');
const change = (now: number, before: number) => (before > 0 ? ((now - before) / before) * 100 : null);

export default function GoogleView({
  stores,
  store,
  demo,
  facts = null,
  pagespeed = null,
  psEnabled = false,
  search = null,
}: {
  stores: StoreTab[];
  store: { slug: string; name: string; url: string; published: boolean } | null;
  demo: boolean;
  facts?: StoreFacts | null;
  pagespeed?: PageSpeedPair | null;
  psEnabled?: boolean;
  search?: { ok: true; data: SearchData } | { ok: false; error: string } | null;
}) {
  const [ps, setPs] = useState<PageSpeedPair | null>(pagespeed);
  const [strategy, setStrategy] = useState<Strategy>('mobile');
  const [error, setError] = useState<string | null>(null);
  const [measuring, setMeasuring] = useState(false);
  const auto = useRef(false);
  const abort = useRef<AbortController | null>(null);

  // Rota comum (não server action), para não travar a navegação do painel enquanto o Google mede.
  const measure = async () => {
    if (!store || abort.current) return;
    const ctrl = new AbortController();
    abort.current = ctrl;
    setError(null);
    setMeasuring(true);
    try {
      const res = await fetch('/api/google/medir', {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({ slug: store.slug }),
        signal: ctrl.signal,
      });
      const r = (await res.json().catch(() => null)) as { ok: true; data: PageSpeedPair } | { ok: false; error: string } | null;
      if (r?.ok) setPs(r.data);
      else setError(r?.error ?? 'O Google não conseguiu medir agora. Tente de novo em alguns minutos.');
    } catch {
      if (!ctrl.signal.aborted) setError('A conexão caiu durante a medição. Tente de novo.');
    } finally {
      if (abort.current === ctrl) {
        abort.current = null;
        setMeasuring(false);
      }
    }
  };

  // Saiu da tela no meio da medição: cancela o pedido (o resultado fica salvo no servidor mesmo assim).
  useEffect(() => () => abort.current?.abort(), []);

  // Sem nota ainda (ou de mais de 7 dias): mede sozinho ao abrir.
  useEffect(() => {
    if (auto.current || demo || !psEnabled || !store?.published) return;
    const last = ps?.mobile?.fetchedAt ?? ps?.desktop?.fetchedAt;
    if (!last || Date.now() - new Date(last).getTime() > STALE_MS) {
      auto.current = true;
      measure();
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  if (!store)
    return (
      <>
        <PageHeader title="Loja no Google" subtitle="A nota e as buscas de cada loja, direto do Google." />
        <div className="panel p-8 text-center">
          <p className="font-display text-lg font-bold text-domu-navy">Você ainda não tem loja</p>
          <p className="mt-1 text-sm text-slate-500">Crie a sua loja e volte aqui para ver como ela aparece no Google.</p>
          <Link href="/painel/lojas/nova" className="btn-primary mt-5 inline-flex">
            Criar minha loja
          </Link>
        </div>
      </>
    );

  const searchData = search?.ok ? search.data : null;
  const tips = facts ? googleTips(facts, ps, searchData) : [];
  const result = ps?.[strategy] ?? null;

  return (
    <>
      <PageHeader
        title="Loja no Google"
        subtitle={demo ? 'Dados de exemplo. Na sua conta, cada loja mostra a nota e as buscas dela, direto do Google.' : 'A nota e as buscas de cada loja, direto do Google.'}
        action={
          <a href={store.url} target="_blank" rel="noopener noreferrer" className="btn-ghost h-10 min-h-0 text-[13px]">
            Ver loja <ExternalLink className="h-3.5 w-3.5" aria-hidden />
          </a>
        }
      />

      {stores.length > 1 && (
        <nav aria-label="Escolha a loja" className="mb-6 flex flex-wrap gap-2">
          {stores.map((s) => {
            const on = s.slug === store.slug;
            return (
              <Link
                key={s.slug}
                href={`/painel/google?loja=${s.slug}`}
                aria-current={on ? 'page' : undefined}
                className={`flex h-10 items-center gap-2 rounded-lg px-3.5 text-sm font-semibold transition ${on ? 'bg-domu-navy text-white' : 'bg-white text-slate-600 hover:text-domu-navy'}`}
              >
                <span className="h-2.5 w-2.5 rounded-sm" style={{ background: s.color }} aria-hidden />
                {s.name}
                {!s.published && <span className={`text-xs font-medium ${on ? 'text-white/60' : 'text-slate-400'}`}>fora do ar</span>}
              </Link>
            );
          })}
        </nav>
      )}

      <div className="grid gap-6 xl:grid-cols-3">
        {/* Nota do Google */}
        <section className="panel p-5 sm:p-6 xl:col-span-2" aria-labelledby="nota">
          <div className="flex flex-wrap items-start justify-between gap-3">
            <div>
              <h2 id="nota" className="font-display text-[15px] font-bold text-domu-navy">
                Nota do Google
              </h2>
              <p className="mt-0.5 text-xs text-slate-500">A mesma nota do PageSpeed Insights, medida na página desta loja.</p>
            </div>
            <div role="group" aria-label="Aparelho" className="inline-flex rounded-lg bg-slate-200/70 p-1">
              {(
                [
                  ['mobile', 'Celular', Smartphone],
                  ['desktop', 'Computador', Monitor],
                ] as const
              ).map(([id, label, Icon]) => (
                <button
                  key={id}
                  type="button"
                  aria-pressed={strategy === id}
                  onClick={() => setStrategy(id)}
                  className={`flex h-9 items-center gap-1.5 rounded-md px-3 text-sm font-semibold transition ${strategy === id ? 'bg-white text-domu-navy shadow-sm' : 'text-slate-600 hover:text-domu-navy'}`}
                >
                  <Icon className="h-4 w-4" aria-hidden /> {label}
                </button>
              ))}
            </div>
          </div>

          {!store.published ? (
            <Notice>Coloque a loja no ar para o Google conseguir medir a nota.</Notice>
          ) : !psEnabled ? (
            <Notice>A nota do Google ainda não está disponível. Em breve ela aparece aqui.</Notice>
          ) : measuring ? (
            <div className="mt-6">
              <BusyStatus
                expected={35}
                messages={['Abrindo a loja como o Google abre…', 'Medindo no celular…', 'Medindo no computador…', 'Conferindo fotos, textos e botões…', 'Quase lá…']}
              />
            </div>
          ) : !result ? (
            <div className="mt-6">
              {error ? <p className="text-sm text-red-700">{error}</p> : <p className="text-sm text-slate-500">Ainda sem nota.</p>}
              <button type="button" onClick={measure} className="btn-primary mt-4 h-10 min-h-0 text-[13px]">
                Medir agora
              </button>
            </div>
          ) : (
            <>
              <div className="mt-6 grid grid-cols-2 gap-5 sm:grid-cols-4">
                {SCORES.map((s) => (
                  <ScoreRing key={s.key} value={result.scores[s.key]} label={s.label} hint={s.hint} />
                ))}
              </div>

              <div className="mt-6 grid gap-x-6 gap-y-3 rounded-lg bg-slate-50 p-4 sm:grid-cols-3 lg:grid-cols-5">
                {METRICS.map((m) => {
                  const v = result.metrics[m.key];
                  const r = scoreRating(v?.score ?? null);
                  return (
                    <div key={m.key}>
                      <p className="text-xs text-slate-500">{m.label}</p>
                      <p className="mt-0.5 flex items-center gap-1.5 font-display text-base font-bold tabular-nums text-domu-navy">
                        {r && <span className={`h-2 w-2 shrink-0 rounded-sm ${RATING[r].dot}`} aria-hidden />}
                        {v?.value || '—'}
                      </p>
                      {r && <p className={`text-[11px] ${RATING[r].text}`}>{RATING[r].label}</p>}
                    </div>
                  );
                })}
              </div>

              <FieldBox result={result} />

              <p className="mt-4 text-xs leading-relaxed text-slate-500">
                Todas as lojas da Domu Sales rodam no mesmo sistema: a parte técnica da nota fica com a gente, e quando melhoramos, a nota de todo mundo sobe. O que muda de uma
                loja para outra são as fotos, os textos e os produtos, e é isso que as dicas ao lado mostram.
              </p>

              <Issues result={result} />

              <div className="mt-5 flex flex-wrap items-center gap-3 border-t border-slate-100 pt-4 text-xs text-slate-500">
                <span>Medido em {when(result.fetchedAt)}</span>
                {!demo && (
                  <button type="button" onClick={measure} className="inline-flex items-center gap-1 font-semibold text-domu-blue hover:underline">
                    <RefreshCw className="h-3.5 w-3.5" aria-hidden /> Medir de novo
                  </button>
                )}
                {error && <span className="text-red-700">{error}</span>}
              </div>
            </>
          )}
        </section>

        {/* Dicas */}
        <section className="panel p-5 sm:p-6" aria-labelledby="dicas">
          <h2 id="dicas" className="font-display text-[15px] font-bold text-domu-navy">
            O que fazer para melhorar
          </h2>
          <p className="mt-0.5 text-xs text-slate-500">Tirado da nota, das buscas e do que está na loja {store.name}.</p>
          {tips.length === 0 ? (
            <p className="mt-5 text-sm text-slate-500">Nada para arrumar agora. Continue colocando produtos e divulgando a loja.</p>
          ) : (
            <ul className="mt-4 grid gap-3">
              {tips.map((t, i) => (
                <TipItem key={i} tip={t} />
              ))}
            </ul>
          )}
        </section>
      </div>

      {/* Buscas */}
      <section className="panel mt-6 p-5 sm:p-6" aria-labelledby="buscas">
        <h2 id="buscas" className="font-display text-[15px] font-bold text-domu-navy">
          Buscas no Google
        </h2>
        <p className="mt-0.5 text-xs text-slate-500">
          {searchData
            ? `De ${dayLabel(searchData.start)} a ${dayLabel(searchData.end)}. O Google mostra os números com 2 a 3 dias de atraso.`
            : 'Quantas vezes a loja apareceu no Google e quem clicou.'}
        </p>
        {!store.published ? (
          <Notice>Coloque a loja no ar para ela aparecer no Google.</Notice>
        ) : !search ? (
          <Notice>Os números das buscas ainda não estão disponíveis. Em breve você vê aqui quantas vezes a loja apareceu no Google e quais buscas trazem gente.</Notice>
        ) : !search.ok ? (
          <Notice>{search.error}</Notice>
        ) : (
          <SearchBlock data={search.data} />
        )}
      </section>
    </>
  );
}

function Notice({ children }: { children: React.ReactNode }) {
  return <p className="mt-5 rounded-lg bg-slate-50 px-4 py-3 text-sm text-slate-600">{children}</p>;
}

function ScoreRing({ value, label, hint }: { value: number | null; label: string; hint: string }) {
  const r = scoreRating(value);
  const C = 2 * Math.PI * 30;
  return (
    <div className="flex flex-col items-center text-center" title={hint}>
      <div className="relative h-[76px] w-[76px]">
        <svg viewBox="0 0 76 76" className="h-full w-full -rotate-90" aria-hidden>
          <circle cx="38" cy="38" r="30" fill="none" strokeWidth="6" className="stroke-slate-200" />
          {value !== null && r && (
            <circle cx="38" cy="38" r="30" fill="none" strokeWidth="6" strokeLinecap="round" className={RATING[r].ring} strokeDasharray={`${(value / 100) * C} ${C}`} />
          )}
        </svg>
        <span className="absolute inset-0 flex items-center justify-center font-display text-xl font-extrabold tabular-nums text-domu-navy">{value ?? '—'}</span>
      </div>
      <p className="mt-2 text-sm font-semibold text-domu-navy">{label}</p>
      {r && <p className={`text-xs ${RATING[r].text}`}>{RATING[r].label}</p>}
      <p className="mt-1 hidden text-[11px] leading-snug text-slate-400 sm:block">{hint}</p>
    </div>
  );
}

/** Visitantes reais (Chrome), quando a página da loja tem visitas suficientes. */
function FieldBox({ result }: { result: PageSpeedResult }) {
  const f = result.field;
  if (!f)
    return (
      <p className="mt-4 text-xs leading-relaxed text-slate-500">
        A nota vem de um teste do Google. Quando a loja tiver visitas suficientes, aparece aqui também a velocidade medida em quem abriu de verdade pelo Chrome.
      </p>
    );
  const items = [
    { label: 'Maior imagem aparece', value: f.lcp ? `${(f.lcp.ms / 1000).toLocaleString('pt-BR', { maximumFractionDigits: 1 })} s` : '—', rating: f.lcp?.rating ?? null },
    { label: 'Resposta ao toque', value: f.inp ? `${int(f.inp.ms)} ms` : '—', rating: f.inp?.rating ?? null },
    { label: 'Pulos na tela', value: f.cls ? f.cls.value.toLocaleString('pt-BR', { maximumFractionDigits: 2 }) : '—', rating: f.cls?.rating ?? null },
  ];
  return (
    <div className="mt-4 rounded-lg p-4 ring-1 ring-slate-200">
      <p className="text-sm font-semibold text-domu-navy">
        Visitantes de verdade (últimos 28 dias): {f.rating ? <span className={RATING[f.rating].text}>{RATING[f.rating].label}</span> : '—'}
      </p>
      <div className="mt-3 grid gap-3 sm:grid-cols-3">
        {items.map((i) => (
          <div key={i.label}>
            <p className="text-xs text-slate-500">{i.label}</p>
            <p className="mt-0.5 flex items-center gap-1.5 font-display font-bold tabular-nums text-domu-navy">
              {i.rating && <span className={`h-2 w-2 rounded-sm ${RATING[i.rating].dot}`} aria-hidden />}
              {i.value}
            </p>
          </div>
        ))}
      </div>
    </div>
  );
}

function Issues({ result }: { result: PageSpeedResult }) {
  const groups = [
    { label: 'Velocidade', items: result.issues.performance },
    { label: 'Google (SEO)', items: result.issues.seo },
    { label: 'Fácil de usar', items: result.issues.accessibility },
  ].filter((g) => g.items.length);
  if (!groups.length) return null;
  const total = groups.reduce((n, g) => n + g.items.length, 0);
  return (
    <details className="group mt-4 rounded-lg bg-slate-50 px-4 py-3">
      <summary className="flex cursor-pointer list-none items-center justify-between gap-3 text-sm font-semibold text-domu-navy">
        O que o Google apontou ({total})
        <ChevronDown className="h-4 w-4 transition group-open:rotate-180" aria-hidden />
      </summary>
      <p className="mt-2 text-xs text-slate-500">Itens técnicos, nas palavras do Google. A maioria é do sistema e fica com a Domu.</p>
      <div className="mt-3 grid gap-4">
        {groups.map((g) => (
          <div key={g.label}>
            <p className="text-xs font-semibold uppercase tracking-wide text-slate-500">{g.label}</p>
            <ul className="mt-1.5 grid gap-1.5">
              {g.items.map((i) => (
                <li key={i.id} className="text-sm text-slate-700">
                  {i.title}
                  {i.detail && <span className="text-slate-400"> · {i.detail}</span>}
                </li>
              ))}
            </ul>
          </div>
        ))}
      </div>
    </details>
  );
}

const TONE = {
  fix: { Icon: AlertTriangle, label: 'Vale arrumar', cls: 'text-amber-700', bg: 'bg-amber-50' },
  idea: { Icon: Lightbulb, label: 'Para crescer', cls: 'text-domu-blue', bg: 'bg-domu-blue-soft' },
  good: { Icon: CheckCircle2, label: 'Indo bem', cls: 'text-emerald-700', bg: 'bg-emerald-50' },
};

function TipItem({ tip }: { tip: GoogleTip }) {
  const t = TONE[tip.tone];
  return (
    <li className="flex gap-3 rounded-lg p-3 ring-1 ring-slate-100">
      <span className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-md ${t.bg} ${t.cls}`}>
        <t.Icon className="h-4 w-4" aria-hidden />
      </span>
      <div className="min-w-0">
        <p className={`text-[11px] font-semibold uppercase tracking-wide ${t.cls}`}>{t.label}</p>
        <p className="mt-0.5 text-sm font-semibold text-domu-navy">{tip.title}</p>
        <p className="mt-1 text-[13px] leading-relaxed text-slate-600">{tip.text}</p>
        {tip.action && (
          <Link href={tip.action.href} className="mt-2 inline-flex text-[13px] font-semibold text-domu-blue hover:underline">
            {tip.action.label}
          </Link>
        )}
      </div>
    </li>
  );
}

function SearchBlock({ data }: { data: SearchData }) {
  const t = data.totals;
  const p = data.previous;
  const tiles = [
    { label: 'Cliques', value: int(t.clicks), delta: change(t.clicks, p.clicks), invert: false, hint: 'Pessoas que clicaram na loja nas buscas.' },
    { label: 'Vezes que apareceu', value: int(t.impressions), delta: change(t.impressions, p.impressions), invert: false, hint: 'Quantas vezes a loja apareceu numa busca.' },
    { label: 'Taxa de clique', value: t.impressions ? pctTxt(t.ctr) : '—', delta: change(t.ctr, p.ctr), invert: false, hint: 'De cada 100 que viram, quantos clicaram.' },
    {
      label: 'Posição média',
      value: t.impressions ? t.position.toLocaleString('pt-BR', { maximumFractionDigits: 1 }) : '—',
      delta: p.position && t.position ? change(t.position, p.position) : null,
      invert: true,
      hint: '1 é o primeiro resultado. Até 10 é a primeira página.',
    },
  ];
  return (
    <>
      <div className="mt-5 grid grid-cols-2 gap-4 lg:grid-cols-4">
        {tiles.map((x) => (
          <div key={x.label} className="rounded-lg bg-slate-50 p-4">
            <p className="text-xs text-slate-500">{x.label}</p>
            <p className="mt-1 font-display text-2xl font-extrabold tabular-nums text-domu-navy">{x.value}</p>
            <div className="mt-1 flex flex-wrap items-center gap-1.5">
              <Delta value={x.delta} invert={x.invert} />
              <span className="text-[11px] text-slate-400">vs. 28 dias antes</span>
            </div>
            <p className="mt-2 text-[11px] leading-snug text-slate-400">{x.hint}</p>
          </div>
        ))}
      </div>

      {data.daily.length > 1 && <DailyChart days={data.daily} />}

      <div className="mt-6 grid gap-6 lg:grid-cols-2">
        <SearchTable title="Buscas que mostraram a loja" hint="O que as pessoas digitaram no Google." rows={data.queries} empty="Ainda sem buscas registradas." />
        <SearchTable title="Páginas que mais apareceram" hint="A loja e as páginas dos produtos." rows={data.pages} empty="Ainda sem páginas registradas." mono />
      </div>
    </>
  );
}

/** Vezes que a loja apareceu por dia (uma série só); o toque/hover mostra também os cliques do dia. */
function DailyChart({ days }: { days: SearchData['daily'] }) {
  const [hover, setHover] = useState<number | null>(null);
  const max = Math.max(1, ...days.map((d) => d.impressions));
  const h = hover !== null ? days[hover] : null;
  return (
    <div className="mt-6">
      <PanelTitle
        title="Vezes que a loja apareceu, por dia"
        hint={h ? `${dayLabel(h.date)}: apareceu ${int(h.impressions)} vezes, ${int(h.clicks)} cliques` : 'Passe o dedo ou o mouse nas barras para ver o dia.'}
      />
      <div className="mt-3 flex h-32 items-end gap-[2px]" onMouseLeave={() => setHover(null)} role="group" aria-label="Aparições por dia">
        {days.map((d, i) => (
          <button
            key={d.date}
            type="button"
            onMouseEnter={() => setHover(i)}
            onFocus={() => setHover(i)}
            onClick={() => setHover(i)}
            aria-label={`${dayLabel(d.date)}: ${d.impressions} aparições, ${d.clicks} cliques`}
            className="group flex h-full flex-1 items-end"
          >
            <span
              className={`w-full rounded-t-[4px] transition-colors ${hover === i ? 'bg-domu-blue' : 'bg-domu-blue/35 group-hover:bg-domu-blue/60'}`}
              style={{ height: `${Math.max(2, (d.impressions / max) * 100)}%` }}
            />
          </button>
        ))}
      </div>
      <div className="mt-1.5 flex justify-between text-[11px] text-slate-400">
        <span>{dayLabel(days[0].date)}</span>
        <span>{dayLabel(days[days.length - 1].date)}</span>
      </div>
    </div>
  );
}

function SearchTable({ title, hint, rows, empty, mono = false }: { title: string; hint: string; rows: SearchData['queries']; empty: string; mono?: boolean }) {
  return (
    <div className="min-w-0">
      <PanelTitle title={title} hint={hint} />
      {rows.length === 0 ? (
        <p className="mt-3 text-sm text-slate-500">{empty}</p>
      ) : (
        <div className="mt-3 overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b border-slate-100 text-left text-xs text-slate-500">
                <th className="py-2 pr-3 font-medium">{mono ? 'Página' : 'Busca'}</th>
                <th className="py-2 pr-3 text-right font-medium">Cliques</th>
                <th className="py-2 pr-3 text-right font-medium">Apareceu</th>
                <th className="py-2 text-right font-medium">Posição</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {rows.map((r) => (
                <tr key={r.key}>
                  <td className={`max-w-[280px] truncate py-2 pr-3 text-domu-navy ${mono ? 'font-mono text-xs' : ''}`} title={r.key}>
                    {r.key}
                  </td>
                  <td className="py-2 pr-3 text-right tabular-nums">{int(r.clicks)}</td>
                  <td className="py-2 pr-3 text-right tabular-nums text-slate-600">{int(r.impressions)}</td>
                  <td className="py-2 text-right tabular-nums text-slate-600">{r.position.toLocaleString('pt-BR', { maximumFractionDigits: 1 })}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
