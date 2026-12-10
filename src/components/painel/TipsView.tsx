'use client';

import { useMemo, useState, useTransition } from 'react';
import Link from 'next/link';
import { ArrowRight, Check, Loader2, Send, Sparkles } from 'lucide-react';
import { TipIcon } from '@/components/painel/Dashboard';
import { BusyStatus } from '@/components/painel/BusyStatus';
import { PageHeader, PanelTitle } from '@/components/painel/ui';
import { DEMO_TIPS } from '@/lib/demo';
import type { RankedTip } from '@/lib/ai/tips';
import { askTipsAction } from '@/lib/ai/tips-actions';
import { change, formatMetric, hydrate, periodDays, shortDate, sumDays, WEEKDAY_LABELS, type SerialDay } from '@/lib/metrics';

const WEEKDAY_NAMES = ['domingo', 'segunda', 'terça', 'quarta', 'quinta', 'sexta', 'sábado'];

/** Prioridade e quanto cada dica pode render (estimativa da IA, na demonstração fixa). */
const EXTRA = [
  { priority: 'Alta', impact: 'pode render cerca de R$ 120 a mais por semana' },
  { priority: 'Média', impact: 'pode render cerca de R$ 80 a mais por semana' },
  { priority: 'Média', impact: 'pode render cerca de R$ 60 a mais por semana' },
];

const QUESTIONS = ['Qual produto devo tirar da loja?', 'Que dia eu mais vendo?', 'Qual programa me paga mais?', 'O que postar esta semana?'];

export default function TipsView({ history: serial, demo, tips: realTips, aiOn }: { history: SerialDay[]; demo: boolean; tips: RankedTip[] | null; aiOn: boolean }) {
  const list: RankedTip[] = demo || !realTips ? DEMO_TIPS.map((t, i) => ({ ...t, priority: EXTRA[i].priority as RankedTip['priority'] })) : realTips;
  const [answer, setAnswer] = useState<{ ok: boolean; text: string } | null>(null);
  const [asking, startAsk] = useTransition();
  const ask = (e: React.FormEvent) => {
    e.preventDefault();
    if (demo || !aiOn) return;
    startAsk(async () => {
      const r = await askTipsAction(question);
      setAnswer(r.ok ? { ok: true, text: r.answer } : { ok: false, text: r.message });
    });
  };
  const history = useMemo(() => hydrate(serial), [serial]);
  const [done, setDone] = useState<Set<number>>(new Set());
  const [question, setQuestion] = useState('');
  const { current, previous } = periodDays(7, history);
  const now = sumDays(current, 'ALL');
  const before = sumDays(previous, 'ALL');
  const growth = change(now.earnings, before.earnings);
  const today = history[history.length - 1].date;
  // Melhor dia da semana nas últimas 4 semanas (pelos ganhos).
  const month = periodDays(30, history).current.slice(-28);
  const byWeekday = WEEKDAY_LABELS.map(
    (_, wd) =>
      sumDays(
        month.filter((d) => d.date.getDay() === wd),
        'ALL',
      ).earnings,
  );
  const best = byWeekday.indexOf(Math.max(...byWeekday));
  const summary = demo
    ? `Seus ganhos ${(growth ?? 0) >= 0 ? 'subiram' : 'caíram'} ${Math.abs(growth ?? 0).toFixed(0)}% na semana. O sábado continua sendo o seu melhor dia, e a luminária precisa de atenção.`
    : now.clicks + now.sales === 0
      ? 'Ainda não há cliques nem vendas nesta semana. Divulgue o link da loja e os números aparecem aqui.'
      : [
          growth === null
            ? `Você ganhou ${formatMetric(now.earnings, 'earnings')} nesta semana.`
            : `Seus ganhos ${growth >= 0 ? 'subiram' : 'caíram'} ${Math.abs(growth).toFixed(0)}% na semana.`,
          byWeekday[best] > 0
            ? `${WEEKDAY_NAMES[best][0].toUpperCase()}${WEEKDAY_NAMES[best].slice(1)} é o seu melhor dia.`
            : `Foram ${now.clicks.toLocaleString('pt-BR')} cliques nos seus produtos.`,
        ].join(' ');

  const toggle = (i: number) =>
    setDone((prev) => {
      const next = new Set(prev);
      if (next.has(i)) next.delete(i);
      else next.add(i);
      return next;
    });

  return (
    <>
      <PageHeader title="Dicas da IA" subtitle="A IA lê seus cliques e vendas e diz o que fazer em seguida." />

      {/* Resumo da semana */}
      <section className="relative overflow-hidden rounded-lg bg-domu-navy p-6 text-white sm:p-8">
        <div aria-hidden className="absolute -right-24 -top-24 h-72 w-72 rounded-full bg-domu-blue/30 blur-3xl" />
        <div className="relative grid gap-6 lg:grid-cols-[minmax(0,1.4fr)_minmax(0,1fr)] lg:items-center">
          <div>
            <p className="flex items-center gap-2 text-xs font-semibold uppercase tracking-[.14em] text-sky-300">
              <Sparkles className="h-3.5 w-3.5" aria-hidden /> Resumo da semana · até {shortDate(today)}
            </p>
            <p className="mt-3 font-display text-2xl font-bold leading-snug tracking-tight sm:text-[1.7rem]">{summary}</p>
          </div>
          <dl className="grid grid-cols-3 gap-4 border-t border-white/10 pt-5 lg:border-l lg:border-t-0 lg:pl-6 lg:pt-0">
            <div>
              <dt className="text-xs text-white/60">Ganhos</dt>
              <dd className="mt-1 font-display text-xl font-bold tabular-nums">{formatMetric(now.earnings, 'earnings', true)}</dd>
            </div>
            <div>
              <dt className="text-xs text-white/60">Vendas</dt>
              <dd className="mt-1 font-display text-xl font-bold tabular-nums">{now.sales}</dd>
            </div>
            <div>
              <dt className="text-xs text-white/60">{demo ? 'Dicas feitas' : 'Cliques'}</dt>
              <dd className="mt-1 font-display text-xl font-bold tabular-nums">{demo ? `${done.size} de ${list.length}` : now.clicks.toLocaleString('pt-BR')}</dd>
            </div>
          </dl>
        </div>
      </section>

      {!demo && list.length === 0 && (
        <section className="panel mt-4 p-6">
          <p className="font-display text-lg font-bold text-domu-navy">Tudo em ordem por aqui</p>
          <p className="mt-1 max-w-2xl text-sm leading-relaxed text-slate-500">
            Nenhuma dica nova nesta semana. Assim que os seus cliques e vendas mostrarem algo, ela aparece aqui.
          </p>
        </section>
      )}

      {/* Dicas */}
      <div className="mt-4 grid gap-3">
        {list.map((t, i) => {
          const ok = done.has(i);
          return (
            <article key={t.title} className={`panel flex flex-col gap-4 p-5 transition sm:flex-row sm:items-start ${ok ? 'opacity-60' : ''}`}>
              <TipIcon tone={t.tone} />
              <div className="min-w-0 flex-1">
                <div className="flex flex-wrap items-center gap-2">
                  <span
                    className={`rounded px-1.5 py-0.5 text-[10px] font-semibold uppercase tracking-wide ${
                      t.priority === 'Alta' ? 'bg-amber-100 text-amber-800' : 'bg-slate-100 text-slate-600'
                    }`}
                  >
                    Prioridade {t.priority.toLowerCase()}
                  </span>
                  {demo && EXTRA[i] && <span className="text-xs text-emerald-700">{EXTRA[i].impact}</span>}
                </div>
                <h2 className={`mt-2 font-display text-lg font-bold leading-snug text-domu-navy ${ok ? 'line-through decoration-slate-400' : ''}`}>{t.title}</h2>
                <p className="mt-1 max-w-3xl text-sm leading-relaxed text-slate-600">{t.body}</p>
              </div>
              <div className="flex shrink-0 gap-2 sm:w-52 sm:flex-col sm:items-stretch">
                <Link href={t.href} className="btn-dark h-10 min-h-0 px-4 text-[13px]">
                  {t.action} <ArrowRight className="h-4 w-4" aria-hidden />
                </Link>
                <button
                  type="button"
                  onClick={() => toggle(i)}
                  aria-pressed={ok}
                  className={`btn h-10 min-h-0 px-4 text-[13px] ${ok ? 'bg-emerald-50 text-emerald-700' : 'bg-slate-100 text-slate-700 hover:bg-slate-200'}`}
                >
                  <Check className="h-4 w-4" aria-hidden /> {ok ? 'Feita' : 'Marcar como feita'}
                </button>
              </div>
            </article>
          );
        })}
      </div>

      {/* Perguntar */}
      <section className="panel mt-4 p-5">
        <PanelTitle title="Pergunte para a IA" hint="Ela responde olhando os números da sua loja." />
        <div className="mt-4 flex flex-wrap gap-2">
          {QUESTIONS.map((q) => (
            <button
              key={q}
              type="button"
              onClick={() => setQuestion(q)}
              className="rounded-md bg-slate-100 px-3 py-2 text-xs font-medium text-slate-700 transition hover:bg-domu-blue-soft hover:text-domu-blue"
            >
              {q}
            </button>
          ))}
        </div>
        <form onSubmit={ask} className="mt-3 flex flex-col gap-2 sm:flex-row">
          <label className="flex-1">
            <span className="sr-only">Sua pergunta</span>
            <input
              value={question}
              onChange={(e) => setQuestion(e.target.value)}
              placeholder="Escreva sua pergunta"
              className="h-11 w-full rounded-md bg-slate-50 px-3 text-sm outline-none ring-1 ring-slate-200 focus:bg-white focus:ring-2 focus:ring-domu-blue"
            />
          </label>
          <button type="submit" disabled={demo || !aiOn || asking || question.trim().length < 3} className="btn-primary disabled:cursor-not-allowed disabled:opacity-60">
            {asking ? <Loader2 className="h-4 w-4 animate-spin" aria-hidden /> : <Send className="h-4 w-4" aria-hidden />} Perguntar
          </button>
        </form>
        {asking && <BusyStatus className="mt-3" expected={8} messages={['Lendo a sua pergunta…', 'Olhando os números da sua loja…', 'Escrevendo a resposta…']} />}
        {!asking && answer && (
          <p
            role="status"
            className={`mt-3 whitespace-pre-line rounded-md p-4 text-sm leading-relaxed ${answer.ok ? 'bg-domu-blue-soft text-domu-navy' : 'bg-amber-50 text-amber-800'}`}
          >
            {answer.text}
          </p>
        )}
        {(demo || !aiOn) && (
          <p className="mt-2 text-xs text-slate-400">
            {demo ? 'Na demonstração as respostas não funcionam.' : 'As respostas chegam quando a IA for ligada. As dicas acima já usam os seus números.'}
          </p>
        )}
      </section>
    </>
  );
}
