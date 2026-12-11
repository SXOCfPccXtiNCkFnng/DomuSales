'use client';

import { useState, useTransition } from 'react';
import type { Plan } from '@/lib/auth/rules';
import { PLANS } from '@/lib/plans';
import type { InternoResult } from '@/lib/interno/actions';

/** Botão que chama uma ação do servidor (já com os argumentos), pede confirmação e mostra o resultado. */
export function ActionButton({ action, label, confirm, tone = 'ghost' }: { action: () => Promise<InternoResult>; label: string; confirm?: string; tone?: 'ghost' | 'danger' }) {
  const [pending, start] = useTransition();
  const [msg, setMsg] = useState<{ ok: boolean; text: string } | null>(null);
  const run = () => {
    if (confirm && !window.confirm(confirm)) return;
    start(async () => {
      const r = await action();
      setMsg(r.ok ? { ok: true, text: r.message } : { ok: false, text: r.error });
      setTimeout(() => setMsg(null), 4000);
    });
  };
  return (
    <span className="inline-flex flex-col items-start gap-1">
      <button
        type="button"
        onClick={run}
        disabled={pending}
        className={`h-8 whitespace-nowrap rounded-md border px-2.5 text-xs font-semibold transition active:scale-[.97] disabled:opacity-50 ${
          tone === 'danger' ? 'border-red-200 bg-white text-red-700 hover:bg-red-50' : 'border-slate-200 bg-white text-domu-ink hover:border-slate-300 hover:bg-slate-50'
        }`}
      >
        {pending ? 'Aguarde…' : label}
      </button>
      {msg && (
        <span role="status" className={`max-w-56 text-[11px] leading-snug ${msg.ok ? 'text-emerald-700' : 'text-red-600'}`}>
          {msg.text}
        </span>
      )}
    </span>
  );
}

/** Troca de plano na lista de contas. */
export function PlanSelect({ value, onChange }: { value: Plan; onChange: (plan: string) => Promise<InternoResult> }) {
  const [pending, start] = useTransition();
  const [plan, setPlan] = useState(value);
  const [err, setErr] = useState('');
  return (
    <span className="inline-flex flex-col gap-1">
      <select
        aria-label="Plano"
        value={plan}
        disabled={pending}
        onChange={(e) => {
          const next = e.target.value as Plan;
          const prev = plan;
          setPlan(next);
          setErr('');
          start(async () => {
            const r = await onChange(next);
            if (!r.ok) {
              setPlan(prev);
              setErr(r.error);
            }
          });
        }}
        className={`h-8 rounded-md border border-slate-200 bg-white px-2 text-xs font-semibold disabled:opacity-50 ${plan === 'PRO' ? 'text-domu-blue' : 'text-domu-ink'}`}
      >
        {PLANS.map((p) => (
          <option key={p.id} value={p.id}>
            {p.name}
          </option>
        ))}
      </select>
      {err && <span className="text-[11px] text-red-600">{err}</span>}
    </span>
  );
}
