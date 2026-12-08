'use client';

import { useMemo, useRef, useState } from 'react';
import { Link2, RefreshCw } from 'lucide-react';
import { ChannelIcon } from '@/components/brand';
import { PageHeader } from '@/components/painel/ui';
import { FEATURED_PROGRAMS, type Channel, type ChannelDef } from '@/lib/channels';
import { formatMetric, hydrate, metricOf, periodDays, sumDays, type Day, type SerialDay } from '@/lib/metrics';
import { saveProgramAction } from '@/lib/painel/actions';

const SIGNUP_HINT: Record<string, string> = {
  SHOPEE: 'Programa de Afiliados Shopee',
  MERCADO_LIVRE: 'Programa de Afiliados Mercado Livre',
  AMAZON: 'Amazon Associados',
  MAGALU: 'Parceiro Magalu',
  SHEIN: 'Programa de afiliados Shein',
  TIKTOK_SHOP: 'Afiliados TikTok Shop',
  HOTMART: 'Afiliado Hotmart',
};

export default function ProgramsView({
  history: serial,
  active: initialActive,
  tags: initialTags,
  demo,
}: {
  history: SerialDay[];
  active: string[];
  tags: Record<string, string>;
  demo: boolean;
}) {
  const history = useMemo(() => hydrate(serial), [serial]);
  const [active, setActive] = useState<Set<string>>(new Set(initialActive));
  const [tags, setTags] = useState<Record<string, string>>(initialTags);
  const [error, setError] = useState<string | null>(null);
  const timers = useRef<Record<string, ReturnType<typeof setTimeout>>>({});
  const current = periodDays(30, history).current;
  const earnings = FEATURED_PROGRAMS.filter((p) => active.has(p.id)).reduce((s, p) => s + sumDays(current, p.id as Channel).earnings, 0);

  const save = async (id: string, on: boolean, tag: string) => {
    const res = await saveProgramAction({ channel: id, on, tag });
    setError(res.ok ? null : res.error);
    return res.ok;
  };

  const toggle = async (id: string) => {
    const on = !active.has(id);
    const flip = (value: boolean) =>
      setActive((prev) => {
        const next = new Set(prev);
        if (value) next.add(id);
        else next.delete(id);
        return next;
      });
    flip(on);
    // Se não gravar, volta como estava.
    if (!(await save(id, on, tags[id] ?? ''))) flip(!on);
  };

  // O ID de afiliado salva sozinho, um instante depois de parar de digitar.
  const onTag = (id: string, v: string) => {
    setTags((t) => ({ ...t, [id]: v }));
    clearTimeout(timers.current[id]);
    timers.current[id] = setTimeout(() => save(id, true, v), 700);
  };

  return (
    <>
      <PageHeader title="Programas de afiliados" subtitle="Ligue os programas em que você é afiliado. Com eles ligados, é só colar o link do produto." />

      <div className="panel mb-5 grid divide-y divide-slate-100 sm:grid-cols-3 sm:divide-x sm:divide-y-0">
        <Stat label="Programas ligados" value={`${active.size} de ${FEATURED_PROGRAMS.length}`} />
        <Stat label="Comissões em 30 dias" value={formatMetric(earnings, 'earnings')} />
        <div className="grid gap-1.5 p-5 text-xs text-slate-600">
          <span className="flex items-center gap-2">
            <Link2 className="h-4 w-4 text-domu-blue" aria-hidden /> Cole o link: o produto entra na loja
          </span>
          <span className="flex items-center gap-2">
            <RefreshCw className="h-4 w-4 text-emerald-600" aria-hidden /> Vendas automáticas: a comissão aparece sozinha (em breve)
          </span>
        </div>
      </div>

      <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3 2xl:grid-cols-4">
        {FEATURED_PROGRAMS.map((p) => (
          <ProgramCard
            key={p.id}
            program={p}
            on={active.has(p.id)}
            onToggle={() => toggle(p.id)}
            tag={tags[p.id] ?? ''}
            onTag={(v) => onTag(p.id, v)}
            history={history}
          />
        ))}
      </div>
      {error && (
        <p className="mt-4 text-sm text-red-600" role="alert">
          {error}
        </p>
      )}
      <p className="mt-8 text-xs text-slate-400">
        {demo ? 'Demonstração: o que você ligar aqui não é gravado. ' : 'Tudo salva sozinho. '}
        Link de outra loja também entra, como &quot;Outra loja&quot;. Os nomes e logos dos programas são marcas de seus donos.
      </p>
    </>
  );
}

function Stat({ label, value }: { label: string; value: string }) {
  return (
    <div className="p-5">
      <p className="text-xs font-medium text-slate-500">{label}</p>
      <p className="mt-1 font-display text-2xl font-bold tracking-tight text-domu-navy tabular-nums">{value}</p>
    </div>
  );
}

function ProgramCard({
  program,
  on,
  onToggle,
  tag,
  onTag,
  history,
}: {
  program: ChannelDef;
  on: boolean;
  onToggle: () => void;
  tag: string;
  onTag: (v: string) => void;
  history: Day[];
}) {
  const id = program.id as Channel;
  const inputId = `tag-${id}`;
  const t = sumDays(periodDays(30, history).current, id);
  return (
    <article className="panel relative flex flex-col overflow-hidden">
      {/* Faixa na cor da marca, para reconhecer o programa de longe */}
      <span aria-hidden className="h-1.5 w-full" style={{ background: program.color }} />
      <div className="flex items-center gap-4 p-5 pb-4">
        <ChannelIcon channel={id} size={48} className="!rounded-lg" />
        <div className="min-w-0 flex-1">
          <p className="font-display text-lg font-bold leading-tight text-domu-navy">{program.label}</p>
          <p className={`mt-0.5 text-xs ${program.sync === 'api' ? 'text-emerald-700' : 'text-slate-500'}`}>
            {program.sync === 'api' ? 'Vendas automáticas em breve' : 'Funciona colando o link'}
          </p>
        </div>
        <button
          type="button"
          role="switch"
          aria-checked={on}
          aria-label={`Sou afiliado do ${program.label}`}
          onClick={onToggle}
          className={`relative h-7 w-12 shrink-0 rounded-md transition active:scale-95 ${on ? 'bg-domu-blue' : 'bg-slate-200'}`}
        >
          <span className={`absolute top-1 h-5 w-5 rounded-[4px] bg-white shadow transition-all ${on ? 'left-6' : 'left-1'}`} />
        </button>
      </div>

      {on ? (
        <>
          <dl className="mx-5 grid grid-cols-3 gap-2 border-t border-slate-100 pt-4 text-sm">
            <div>
              <dt className="text-[11px] text-slate-500">Vendas · 30 dias</dt>
              <dd className="mt-0.5 font-semibold text-domu-navy tabular-nums">{formatMetric(t.sales, 'sales')}</dd>
            </div>
            <div>
              <dt className="text-[11px] text-slate-500">Comissão</dt>
              <dd className="mt-0.5 font-semibold text-domu-navy tabular-nums">{formatMetric(t.earnings, 'earnings', true)}</dd>
            </div>
            <div>
              <dt className="text-[11px] text-slate-500">Conversão</dt>
              <dd className="mt-0.5 font-semibold text-domu-navy tabular-nums">{formatMetric(metricOf(t, 'conversion'), 'conversion')}</dd>
            </div>
          </dl>
          <label htmlFor={inputId} className="mt-auto grid gap-1.5 p-5 pt-4 text-xs font-medium text-slate-600">
            Seu ID de afiliado (opcional)
            <input
              id={inputId}
              value={tag}
              onChange={(e) => onTag(e.target.value)}
              placeholder="Ex.: ana-achadinhos"
              className="h-10 rounded-md bg-slate-50 px-3 text-sm font-normal outline-none ring-1 ring-slate-200 focus:bg-white focus:ring-2 focus:ring-domu-blue"
            />
          </label>
        </>
      ) : (
        <p className="mx-5 mb-5 mt-auto border-t border-slate-100 pt-4 text-sm text-slate-500">
          Ainda não é afiliado? Procure por &quot;{SIGNUP_HINT[id]}&quot;, faça o cadastro e depois ligue aqui.
        </p>
      )}
    </article>
  );
}
