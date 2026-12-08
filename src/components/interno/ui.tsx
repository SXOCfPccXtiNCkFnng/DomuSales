import Link from 'next/link';
import { Search } from 'lucide-react';

/** Número grande com rótulo e uma linha de apoio. */
export function Stat({ label, value, hint }: { label: string; value: string; hint?: string }) {
  return (
    <div className="panel p-5">
      <p className="text-sm font-semibold text-slate-600">{label}</p>
      <p className="mt-1 font-display text-[1.7rem] font-extrabold tabular-nums leading-tight text-domu-navy">{value}</p>
      {hint && <p className="mt-1 text-xs text-slate-500">{hint}</p>}
    </div>
  );
}

/** Aviso quando a migração do painel interno ainda não rodou, ou o banco devolveu erro. */
export function DataNotice({ missing, error }: { missing?: boolean; error?: string | null }) {
  if (!missing && !error) return null;
  return (
    <div role="alert" className="mb-6 rounded-lg border border-amber-200 bg-amber-50 px-4 py-3 text-sm text-amber-900">
      {missing ? (
        <>
          Falta rodar a migração <code className="font-mono text-[13px]">supabase/migrations/0007_interno.sql</code> no Supabase (SQL Editor). Sem ela, parte dos números não
          aparece.
        </>
      ) : (
        <>O banco devolveu um erro: {error}</>
      )}
    </div>
  );
}

/** Busca por GET (a tela continua funcionando sem JavaScript). */
export function SearchForm({ action, q, placeholder, hidden }: { action: string; q: string; placeholder: string; hidden?: Record<string, string> }) {
  return (
    <form action={action} role="search" className="relative w-full sm:w-80">
      <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" aria-hidden />
      <input
        type="search"
        name="q"
        defaultValue={q}
        placeholder={placeholder}
        aria-label={placeholder}
        className="h-10 w-full rounded-lg border border-slate-200 bg-white pl-9 pr-3 text-sm outline-none transition focus:border-domu-blue focus:ring-2 focus:ring-domu-blue/15"
      />
      {hidden && Object.entries(hidden).map(([k, v]) => <input key={k} type="hidden" name={k} value={v} />)}
    </form>
  );
}

/** Filtros em linha (links), com a contagem de cada um. */
export function FilterLinks({ items, active }: { items: { id: string; label: string; href: string; count?: number }[]; active: string }) {
  return (
    <div role="group" aria-label="Filtro" className="inline-flex flex-wrap rounded-lg bg-slate-200/70 p-1">
      {items.map((it) => (
        <Link
          key={it.id}
          href={it.href}
          aria-current={active === it.id ? 'true' : undefined}
          className={`flex h-8 items-center gap-1.5 rounded-md px-3 text-sm font-semibold transition ${
            active === it.id ? 'bg-white text-domu-navy shadow-sm' : 'text-slate-600 hover:text-domu-navy'
          }`}
        >
          {it.label}
          {it.count !== undefined && <span className="text-xs tabular-nums text-slate-400">{it.count}</span>}
        </Link>
      ))}
    </div>
  );
}

export function Empty({ children }: { children: React.ReactNode }) {
  return <p className="px-5 py-10 text-center text-sm text-slate-500">{children}</p>;
}

/** Estilo das tabelas do painel interno. */
export const TH = 'whitespace-nowrap px-4 py-3 text-left text-xs font-semibold text-slate-500';
export const TD = 'whitespace-nowrap px-4 py-3 align-top';
