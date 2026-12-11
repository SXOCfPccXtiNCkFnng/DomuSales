'use client';

import { useActionState, useState } from 'react';
import Link from 'next/link';
import { Check, Loader2 } from 'lucide-react';
import { Logo } from '@/components/brand';
import { choosePlanAction, type PlanPickState } from '@/lib/auth/plan-actions';
import type { Plan } from '@/lib/auth/rules';
import { PLANS } from '@/lib/plans';
import { brl } from '@/lib/demo';
import { GUARANTEE_DAYS } from '@/lib/billing/rules';

/**
 * Primeira vez depois do login: a pessoa escolhe Inicial, Essencial ou Pro.
 * Com a cobrança ligada, o botão leva ao pagamento (/assinatura); sem ela, só confirma o plano.
 */
export default function PlanPicker({ initial, demo, billing = false }: { initial: Plan; demo: boolean; billing?: boolean }) {
  const [selected, setSelected] = useState<Plan>(initial);
  const [state, action, pending] = useActionState<PlanPickState, FormData>(choosePlanAction, {});

  return (
    <div className="min-h-screen bg-domu-paper">
      <div className="mx-auto flex min-h-screen w-full max-w-5xl flex-col px-5 py-6 sm:px-8">
        <Logo />

        <div className="mx-auto flex w-full max-w-4xl flex-1 flex-col justify-center py-12">
          <p className="text-xs font-semibold uppercase tracking-[.14em] text-domu-blue">Quase lá</p>
          <h1 className="mt-3 font-display text-[2.2rem] font-extrabold leading-[1.08] tracking-[-0.035em] text-domu-navy sm:text-[2.6rem]">
            Escolha o <span className="whitespace-nowrap font-serif text-[1.1em] font-normal italic tracking-[-0.01em] text-domu-blue">seu plano.</span>
          </h1>
          <p className="mt-3 max-w-xl text-[15px] leading-relaxed text-slate-600">
            {billing
              ? 'Você pode mudar depois. No próximo passo, escolha mensal ou anual (2 meses grátis) e pague por Pix ou cartão.'
              : 'Você pode mudar depois. Por enquanto, só confirme com qual plano quer começar.'}
          </p>

          <form action={action} className="mt-10 grid gap-4">
            <input type="hidden" name="plan" value={selected} />
            <div className="grid gap-4 md:grid-cols-3">
              {PLANS.map((p) => {
                const on = selected === p.id;
                return (
                  <button
                    key={p.id}
                    type="button"
                    onClick={() => setSelected(p.id)}
                    aria-pressed={on}
                    className={`relative flex flex-col rounded-xl p-6 text-left transition ${
                      on ? 'bg-white ring-2 ring-domu-blue shadow-[0_8px_24px_-12px_rgb(5_96_240/0.45)]' : 'bg-white/70 ring-1 ring-slate-200 hover:ring-slate-300'
                    }`}
                  >
                    {p.highlight && <span className="absolute right-4 top-4 rounded-md bg-domu-blue-soft px-2 py-0.5 text-[11px] font-semibold text-domu-blue">Recomendado</span>}
                    <p className="font-serif text-2xl italic text-domu-navy">{p.name}</p>
                    <p className="mt-4 font-display text-3xl font-extrabold tracking-tight text-domu-navy">
                      {brl(p.price)}
                      <span className="ml-1 text-sm font-medium text-slate-500">/mês</span>
                    </p>
                    <p className="mt-1 text-sm text-slate-500">{p.blurb}</p>
                    <ul className="mt-5 grid gap-2 text-[13px] text-slate-600">
                      {p.features.map((f) => (
                        <li key={f} className="flex items-start gap-2">
                          <Check className="mt-0.5 h-3.5 w-3.5 shrink-0 text-domu-blue" aria-hidden />
                          {f}
                        </li>
                      ))}
                    </ul>
                    <span className={`mt-5 flex h-5 w-5 items-center justify-center rounded border ${on ? 'border-domu-blue bg-domu-blue text-white' : 'border-slate-300'}`}>
                      {on && <Check className="h-3 w-3" strokeWidth={3} aria-hidden />}
                    </span>
                  </button>
                );
              })}
            </div>

            {state.error && (
              <p role="alert" className="rounded-lg border border-red-200 bg-red-50 px-3.5 py-2.5 text-sm text-red-700">
                {state.error}
              </p>
            )}

            <button type="submit" disabled={pending} className="btn-primary mt-2 h-12 w-full text-[15px] disabled:cursor-not-allowed disabled:opacity-70">
              {pending && <Loader2 className="h-4 w-4 animate-spin" aria-hidden />}
              {pending ? 'Salvando…' : billing ? 'Continuar para o pagamento' : `Continuar com o ${PLANS.find((p) => p.id === selected)?.name}`}
            </button>

            <p className="text-center text-xs text-slate-500">
              Sem fidelidade. Cancele quando quiser, e nos {GUARANTEE_DAYS} primeiros dias devolvemos o valor.{' '}
              <Link href="/termos" className="font-medium text-domu-blue hover:underline">
                Termos de uso
              </Link>
            </p>

            {demo && (
              <p className="border-t border-slate-200 pt-4 text-xs leading-relaxed text-slate-500">
                Modo demonstração: o banco ainda não está ligado. O plano fica só neste navegador.
              </p>
            )}
          </form>
        </div>
      </div>
    </div>
  );
}
