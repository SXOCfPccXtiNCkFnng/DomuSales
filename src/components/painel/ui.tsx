import Link from 'next/link';
import { ArrowDownRight, ArrowUpRight, Lock } from 'lucide-react';

export function PageHeader({ title, subtitle, action }: { title: string; subtitle?: string; action?: React.ReactNode }) {
  return (
    <div className="mb-6 flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
      <div>
        <h1 className="font-display text-[1.65rem] font-extrabold tracking-tight text-domu-navy">{title}</h1>
        {subtitle && <p className="mt-1 text-sm text-slate-500">{subtitle}</p>}
      </div>
      {action && <div className="flex flex-wrap items-center gap-2">{action}</div>}
    </div>
  );
}

/** Título de um bloco do painel, com uma ação opcional à direita. */
export function PanelTitle({ title, hint, action }: { title: string; hint?: string; action?: React.ReactNode }) {
  return (
    <div className="flex flex-wrap items-start justify-between gap-3">
      <div>
        <h2 className="font-display text-[15px] font-bold text-domu-navy">{title}</h2>
        {hint && <p className="mt-0.5 text-xs text-slate-500">{hint}</p>}
      </div>
      {action}
    </div>
  );
}

/** Botões de escolha única, lado a lado (período, abas). */
export function Segmented<T extends string | number>({
  options,
  value,
  onChange,
  label,
}: {
  options: { value: T; label: string }[];
  value: T;
  onChange: (v: T) => void;
  label: string;
}) {
  return (
    <div role="group" aria-label={label} className="inline-flex rounded-lg bg-slate-200/70 p-1">
      {options.map((o) => (
        <button
          key={o.value}
          type="button"
          aria-pressed={value === o.value}
          onClick={() => onChange(o.value)}
          className={`h-9 rounded-md px-3.5 text-sm font-semibold transition active:scale-[.97] ${
            value === o.value ? 'bg-white text-domu-navy shadow-sm' : 'text-slate-600 hover:text-domu-navy'
          }`}
        >
          {o.label}
        </button>
      ))}
    </div>
  );
}

/** Variação contra o período anterior: seta e texto, nunca só a cor. */
export function Delta({ value, invert = false }: { value: number | null; invert?: boolean }) {
  if (value === null || !Number.isFinite(value)) return <span className="text-xs text-slate-400">sem comparação</span>;
  const up = value >= 0;
  const good = invert ? !up : up;
  const Icon = up ? ArrowUpRight : ArrowDownRight;
  return (
    <span className={`inline-flex items-center gap-0.5 text-xs font-semibold tabular-nums ${good ? 'text-emerald-700' : 'text-red-600'}`}>
      <Icon className="h-3.5 w-3.5" aria-hidden />
      {Math.abs(value).toLocaleString('pt-BR', { maximumFractionDigits: 1 })}%
    </span>
  );
}

export function ProGate({ title, body, plan = 'Pro' }: { title: string; body: string; /** Nome do plano que libera. */ plan?: string }) {
  return (
    <div className="panel flex flex-col gap-4 p-6 sm:flex-row sm:items-center">
      <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-lg bg-domu-blue-soft text-domu-blue">
        <Lock className="h-5 w-5" aria-hidden />
      </span>
      <div className="flex-1">
        <p className="font-display font-bold text-domu-navy">{title}</p>
        <p className="mt-1 text-sm text-slate-500">{body}</p>
      </div>
      <Link href="/painel/configuracoes#plano" className="btn-primary shrink-0">
        Ver plano {plan}
      </Link>
    </div>
  );
}
