'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { ArrowRight, ArrowUpRight, BookOpen, Check, ChevronDown, Clock, GraduationCap, Lightbulb, MonitorPlay, Route, Sparkles } from 'lucide-react';
import { PageHeader } from './ui';
import { ChannelIcon } from '@/components/brand';
import type { Plan } from '@/lib/auth/rules';
import { PLAN_IDS } from '@/lib/plans';
import { COURSES, JOURNEY, LESSONS, SALES_VIDEO, TUTORIALS, type JourneyCheck, type Tutorial } from '@/lib/learn/content';
import type { StartTab } from '@/app/painel/comece/page';

const TAB_LIST: { id: StartTab; label: string; icon: typeof Route }[] = [
  { id: 'caminho', label: 'Seu caminho', icon: Route },
  { id: 'aprender', label: 'Aprenda a vender', icon: BookOpen },
  { id: 'tutorial', label: 'Como usar a plataforma', icon: MonitorPlay },
  { id: 'cursos', label: 'Cursos gratuitos', icon: GraduationCap },
];

/** Vídeo sem som (é só ver e clicar), com controles; só carrega quando a pessoa aperta o play. */
function SilentVideo({ src, poster, title, className = '' }: { src: string; poster: string; title: string; className?: string }) {
  return (
    <video
      src={src}
      poster={poster}
      controls
      muted
      playsInline
      preload="none"
      aria-label={`Vídeo: ${title}`}
      className={`aspect-[16/10] w-full rounded-lg bg-slate-900 object-cover ${className}`}
    />
  );
}

export default function StartSelling({
  auto,
  accountKey,
  plan,
  sellerOrigin,
  tab: initialTab,
}: {
  auto: Record<Exclude<JourneyCheck, 'manual'>, boolean>;
  accountKey: string;
  /** Plano da conta (na demonstração, tudo liberado). */
  plan: Plan;
  sellerOrigin: 'ml' | 'shopee' | null;
  tab: StartTab;
}) {
  const [tab, setTab] = useState<StartTab>(initialTab);
  // Passos que não dá para saber sozinho ("coloquei o link na bio"): a pessoa marca, fica no navegador.
  const storageKey = `ds_comece_${accountKey}`;
  const [manual, setManual] = useState<string[]>([]);
  useEffect(() => {
    try {
      setManual(JSON.parse(localStorage.getItem(storageKey) || '[]'));
    } catch {
      /* sem armazenamento */
    }
  }, [storageKey]);
  const toggle = (id: string) =>
    setManual((m) => {
      const next = m.includes(id) ? m.filter((x) => x !== id) : [...m, id];
      try {
        localStorage.setItem(storageKey, JSON.stringify(next));
      } catch {
        /* sem armazenamento */
      }
      return next;
    });

  const isDone = (s: (typeof JOURNEY)[number]) => (s.check === 'manual' ? manual.includes(s.id) : auto[s.check]);
  const doneCount = JOURNEY.filter(isDone).length;
  const next = JOURNEY.find((s) => !isDone(s));

  const go = (t: StartTab) => {
    setTab(t);
    const url = new URL(window.location.href);
    url.searchParams.set('aba', t);
    window.history.replaceState(null, '', url);
  };

  return (
    <>
      <PageHeader title="Comece a vender" subtitle="O passo a passo para a sua loja vender, como usar cada parte da plataforma e cursos gratuitos." />

      {/* Andamento */}
      <div className="panel mb-6 grid gap-5 p-5 sm:p-6 lg:grid-cols-[1fr_auto] lg:items-center">
        <div>
          <p className="text-sm font-semibold text-domu-navy">
            Seu caminho: {doneCount} de {JOURNEY.length} passos
          </p>
          <div className="mt-3 flex gap-1.5" aria-hidden>
            {JOURNEY.map((s) => (
              <span key={s.id} className={`h-2 flex-1 rounded-sm ${isDone(s) ? 'bg-emerald-500' : 'bg-slate-200'}`} />
            ))}
          </div>
          <p className="mt-3 text-sm text-slate-500">
            {next ? (
              <>
                Próximo passo: <span className="font-semibold text-slate-700">{next.title}</span>
              </>
            ) : (
              'Você fez todos os passos. Agora é constância: siga a rotina de 30 minutos.'
            )}
          </p>
        </div>
        {next ? (
          <Link href={next.action.href} className="btn-primary inline-flex h-11 min-h-0 w-full justify-center sm:w-auto">
            {next.action.label} <ArrowRight className="h-4 w-4" aria-hidden />
          </Link>
        ) : (
          <button type="button" onClick={() => go('aprender')} className="btn-primary inline-flex h-11 min-h-0">
            Ver a rotina <ArrowRight className="h-4 w-4" aria-hidden />
          </button>
        )}
      </div>

      {/* Abas */}
      <div role="tablist" aria-label="Partes do Comece a vender" className="mb-6 flex gap-1 overflow-x-auto rounded-lg bg-white p-1 [scrollbar-width:none]">
        {TAB_LIST.map(({ id, label, icon: Icon }) => (
          <button
            key={id}
            type="button"
            role="tab"
            aria-selected={tab === id}
            onClick={() => go(id)}
            className={`flex min-h-[44px] shrink-0 items-center gap-2 rounded-md px-4 text-sm font-semibold transition ${tab === id ? 'bg-domu-navy text-white' : 'text-slate-600 hover:bg-slate-100'}`}
          >
            <Icon className="h-4 w-4" aria-hidden /> {label}
          </button>
        ))}
      </div>

      {tab === 'caminho' && (
        <ol className="grid gap-3">
          {JOURNEY.map((s, i) => {
            const done = isDone(s);
            const current = next?.id === s.id;
            return (
              <li key={s.id} className={`panel flex flex-col gap-4 p-5 sm:flex-row sm:items-center ${current ? 'ring-2 ring-domu-blue/60' : ''}`}>
                <span
                  className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-lg text-sm font-bold ${done ? 'bg-emerald-500 text-white' : current ? 'bg-domu-blue text-white' : 'bg-slate-100 text-slate-500'}`}
                  aria-hidden
                >
                  {done ? <Check className="h-4 w-4" /> : i + 1}
                </span>
                <div className="min-w-0 flex-1">
                  <p className={`font-display text-[15px] font-bold ${done ? 'text-slate-500 line-through decoration-slate-300' : 'text-domu-navy'}`}>{s.title}</p>
                  <p className="mt-0.5 text-sm text-slate-500">{s.text}</p>
                </div>
                <div className="flex shrink-0 flex-wrap items-center gap-2">
                  {s.check === 'manual' ? (
                    <button
                      type="button"
                      onClick={() => toggle(s.id)}
                      aria-pressed={done}
                      className={`inline-flex min-h-[40px] items-center gap-1.5 rounded-lg px-3 text-sm font-semibold ring-1 transition ${done ? 'bg-emerald-50 text-emerald-700 ring-emerald-200' : 'text-slate-600 ring-slate-200 hover:bg-slate-50'}`}
                    >
                      <Check className="h-4 w-4" aria-hidden /> {done ? 'Feito' : 'Já fiz'}
                    </button>
                  ) : (
                    done && <span className="text-xs font-semibold text-emerald-700">Marcado sozinho</span>
                  )}
                  {!done && (
                    <Link
                      href={s.action.href}
                      className={`inline-flex min-h-[40px] items-center gap-1.5 rounded-lg px-3.5 text-sm font-semibold transition ${current ? 'bg-domu-blue text-white hover:brightness-110' : 'text-domu-blue hover:bg-domu-blue/5'}`}
                    >
                      {s.action.label} <ArrowRight className="h-4 w-4" aria-hidden />
                    </Link>
                  )}
                </div>
              </li>
            );
          })}
        </ol>
      )}

      {tab === 'aprender' && (
        <div className="grid gap-6">
          <div className="panel grid gap-6 p-5 sm:p-6 lg:grid-cols-[1.3fr_1fr] lg:items-center">
            <SilentVideo src={SALES_VIDEO.src} poster={SALES_VIDEO.poster} title="Aprenda a vender do zero" />
            <div>
              <p className="text-xs font-bold uppercase tracking-[.14em] text-domu-blue">Aula completa · sem som</p>
              <h2 className="mt-2 font-display text-2xl font-extrabold tracking-tight text-domu-navy">Aprenda a vender do zero</h2>
              <p className="mt-2 text-sm leading-relaxed text-slate-600">
                O que vender, onde divulgar, como postar e a rotina de cada dia, em poucos minutos. É só assistir: os textos aparecem na tela. Abaixo está tudo escrito, para
                consultar quando quiser.
              </p>
            </div>
          </div>

          <div className="grid gap-3">
            {LESSONS.map((l, i) => (
              <details key={l.id} className="panel group overflow-hidden" open={i === 0}>
                <summary className="flex cursor-pointer list-none items-center gap-4 p-5 [&::-webkit-details-marker]:hidden">
                  <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-domu-blue/10 text-sm font-bold text-domu-blue">{i + 1}</span>
                  <div className="min-w-0 flex-1">
                    <p className="font-display text-[15px] font-bold text-domu-navy">{l.title}</p>
                    <p className="mt-0.5 text-sm text-slate-500">{l.summary}</p>
                  </div>
                  <span className="hidden items-center gap-1 text-xs text-slate-400 sm:flex">
                    <Clock className="h-3.5 w-3.5" aria-hidden /> {l.minutes} min
                  </span>
                  <ChevronDown className="h-5 w-5 shrink-0 text-slate-400 transition group-open:rotate-180" aria-hidden />
                </summary>
                <div className="grid gap-5 border-t border-slate-100 p-5 sm:p-6 lg:grid-cols-3">
                  {l.blocks.map((b) => (
                    <div key={b.title}>
                      <p className="text-sm font-bold text-domu-navy">{b.title}</p>
                      <ul className="mt-2 grid gap-2 text-sm leading-relaxed text-slate-600">
                        {b.points.map((p) => (
                          <li key={p} className="flex gap-2">
                            <span className="mt-2 h-1.5 w-1.5 shrink-0 rounded-sm bg-domu-blue" aria-hidden />
                            {p}
                          </li>
                        ))}
                      </ul>
                    </div>
                  ))}
                  <p className="flex gap-2.5 rounded-lg bg-amber-50 p-4 text-sm leading-relaxed text-amber-900 lg:col-span-3">
                    <Lightbulb className="mt-0.5 h-4 w-4 shrink-0" aria-hidden />
                    <span>
                      <span className="font-semibold">Para fazer hoje:</span> {l.todo}
                    </span>
                  </p>
                </div>
              </details>
            ))}
          </div>
        </div>
      )}

      {tab === 'tutorial' && (
        <div className="grid gap-8">
          <TutorialGroup title="Para todos os planos" hint="O básico para montar, divulgar e acompanhar a loja." items={TUTORIALS.filter((t) => !t.plan && !t.inPerson)} />
          <TutorialGroup
            title="Para quem vende pessoalmente"
            hint="Loja física, feira ou encomenda: os produtos que você tem em mãos também entram na loja."
            items={TUTORIALS.filter((t) => t.inPerson)}
            sellerOrigin={sellerOrigin}
          />
          <TutorialGroup
            title="Vídeos e WhatsApp"
            hint="Vídeos com IA a partir do Essencial; atendente e disparos no Pro. Veja como funcionam antes de mudar."
            items={TUTORIALS.filter((t) => t.plan)}
            isLocked={(t) => Boolean(t.plan && PLAN_IDS.indexOf(plan) < PLAN_IDS.indexOf(t.plan))}
          />
        </div>
      )}

      {tab === 'cursos' && (
        <div>
          <p className="mb-4 text-sm text-slate-500">Cursos e guias gratuitos e oficiais, de quem entende do assunto. Abrem no site de cada um.</p>
          <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
            {COURSES.map((c) => (
              <a key={c.href} href={c.href} target="_blank" rel="noopener noreferrer" className="panel-link group flex flex-col p-5">
                <div className="flex items-center justify-between gap-2">
                  <span className="rounded-md bg-slate-100 px-2 py-1 text-[11px] font-semibold uppercase tracking-wide text-slate-600">{c.tag}</span>
                  <span className="text-xs font-semibold text-emerald-700">Gratuito</span>
                </div>
                <p className="mt-3 font-display text-[15px] font-bold text-domu-navy">{c.title}</p>
                <p className="text-xs font-medium text-slate-400">{c.by}</p>
                <p className="mt-2 flex-1 text-sm leading-relaxed text-slate-600">{c.text}</p>
                <span className="mt-4 inline-flex items-center gap-1 text-sm font-semibold text-domu-blue">
                  Abrir <ArrowUpRight className="h-4 w-4 transition group-hover:-translate-y-0.5 group-hover:translate-x-0.5" aria-hidden />
                </span>
              </a>
            ))}
          </div>
        </div>
      )}
    </>
  );
}

function TutorialGroup({
  title,
  hint,
  items,
  isLocked = () => false,
  sellerOrigin = null,
}: {
  title: string;
  hint: string;
  items: Tutorial[];
  /** Ferramenta que o plano da pessoa ainda não libera. */
  isLocked?: (t: Tutorial) => boolean;
  /** Loja do vendedor liberada (ML primeiro); null = ainda esperando a aprovação dos apps. */
  sellerOrigin?: 'ml' | 'shopee' | null;
}) {
  const anyLocked = items.some(isLocked);
  return (
    <section>
      <div className="mb-4 flex flex-wrap items-end justify-between gap-3">
        <div>
          <h2 className="flex items-center gap-2 font-display text-lg font-extrabold text-domu-navy">{title}</h2>
          <p className="text-sm text-slate-500">{hint}</p>
        </div>
        {anyLocked && (
          <Link
            href="/painel/configuracoes#plano"
            className="inline-flex min-h-[40px] items-center gap-1.5 rounded-lg bg-domu-navy px-4 text-sm font-semibold text-white hover:brightness-125"
          >
            <Sparkles className="h-4 w-4" aria-hidden /> Ver os planos
          </Link>
        )}
      </div>
      <div className="grid gap-4 md:grid-cols-2 2xl:grid-cols-3">
        {items.map((t) => {
          const soon = t.seller && !sellerOrigin;
          const locked = isLocked(t);
          const href = t.seller && sellerOrigin ? `/painel/produtos?origem=${sellerOrigin}` : t.href;
          return (
            <article key={t.id} className="panel flex flex-col p-4">
              {t.video ? (
                <SilentVideo src={t.video} poster={t.video.replace(/\.mp4$/, '.jpg')} title={t.title} />
              ) : (
                <div className="flex aspect-[16/10] w-full flex-col items-center justify-center gap-3 rounded-lg bg-slate-100 px-6 text-center">
                  <div className="flex items-center gap-2">
                    <ChannelIcon channel="MERCADO_LIVRE" size={40} />
                    <ChannelIcon channel="SHOPEE" size={40} />
                  </div>
                  <p className="max-w-[260px] text-[13px] leading-relaxed text-slate-500">
                    {soon
                      ? 'Estamos esperando o Mercado Livre e a Shopee liberarem a conexão. Quando liberar, o botão aparece em Produtos.'
                      : 'Já dá para conectar: abra Produtos e escolha a sua loja.'}
                  </p>
                </div>
              )}
              <div className="flex flex-1 flex-col px-1 pt-4">
                <h3 className="flex flex-wrap items-center gap-2 font-display text-[15px] font-bold text-domu-navy">
                  {t.title}
                  {soon && <span className="rounded-md bg-amber-100 px-1.5 py-0.5 text-[10px] font-bold uppercase text-amber-800">Em breve</span>}
                  {t.plan && (
                    <span className="rounded-md bg-domu-navy px-1.5 py-0.5 text-[10px] font-bold uppercase text-white">{t.plan === 'PRO' ? 'Pro' : 'Essencial e Pro'}</span>
                  )}
                </h3>
                <p className="mt-0.5 text-sm text-slate-500">{t.text}</p>
                <ol className="mt-3 grid flex-1 gap-1.5 text-sm text-slate-600">
                  {t.steps.map((s, i) => (
                    <li key={s} className="flex gap-2">
                      <span className="mt-px flex h-5 w-5 shrink-0 items-center justify-center rounded-md bg-slate-100 text-[11px] font-bold text-slate-500">{i + 1}</span>
                      {s}
                    </li>
                  ))}
                </ol>
                {!locked && !soon && (
                  <Link href={href} className="mt-4 inline-flex min-h-[40px] w-fit items-center gap-1.5 text-sm font-semibold text-domu-blue hover:underline">
                    Abrir agora <ArrowRight className="h-4 w-4" aria-hidden />
                  </Link>
                )}
              </div>
            </article>
          );
        })}
      </div>
    </section>
  );
}
