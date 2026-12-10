'use client';

import { useState, useTransition } from 'react';
import { Loader2 } from 'lucide-react';
import { createCouponAction, type CouponInput } from '@/lib/interno/actions';
import { PLANS } from '@/lib/plans';
import { brl } from '@/lib/demo';
import { couponLabel, discounted, normalizeCode } from '@/lib/billing/rules';

const EMPTY: CouponInput = { code: '', kind: 'PERCENT', amount: '', months: '1', plan: '', maxUses: '', expiresOn: '', note: '' };

const FIELD = 'h-10 rounded-md border border-slate-200 bg-white px-3 text-sm text-domu-ink outline-none transition focus:border-domu-blue focus:ring-2 focus:ring-domu-blue/15';
const FULL = `${FIELD} w-full`;
const LABEL = 'grid gap-1.5 text-[13px] font-semibold text-domu-navy';

/** Formulário de novo cupom, com a prévia do valor em cada plano. */
export default function CouponForm() {
  const [f, setF] = useState<CouponInput>(EMPTY);
  const [msg, setMsg] = useState<{ ok: boolean; text: string } | null>(null);
  const [pending, start] = useTransition();
  const set = (k: keyof CouponInput) => (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>) => setF((s) => ({ ...s, [k]: e.target.value }));

  const amount = Number(f.amount.replace(',', '.'));
  const kind = f.kind === 'FIXED' ? 'FIXED' : f.kind === 'FREE' ? 'FREE' : 'PERCENT';
  const free = kind === 'FREE';
  const months = f.months ? Number(f.months) : null;
  const valid = free || (Number.isFinite(amount) && amount > 0);

  const submit = (e: React.FormEvent) => {
    e.preventDefault();
    setMsg(null);
    start(async () => {
      const r = await createCouponAction(f);
      setMsg(r.ok ? { ok: true, text: r.message } : { ok: false, text: r.error });
      if (r.ok) setF(EMPTY);
    });
  };

  return (
    <form onSubmit={submit} className="panel p-5">
      <h2 className="font-display text-lg font-extrabold text-domu-navy">Novo cupom</h2>
      <div className="mt-4 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <label className={LABEL}>
          Código
          <input
            value={f.code}
            onChange={(e) => setF((s) => ({ ...s, code: normalizeCode(e.target.value) }))}
            placeholder="BEMVINDO"
            className={`${FULL} font-mono uppercase`}
            required
          />
        </label>
        <label className={LABEL}>
          Tipo
          <select value={f.kind} onChange={set('kind')} className={FULL}>
            <option value="PERCENT">Desconto em %</option>
            <option value="FIXED">Desconto em R$</option>
            <option value="FREE">Meses grátis</option>
          </select>
        </label>
        {!free && (
          <div className={LABEL}>
            Desconto
            <div className="flex gap-2">
              <input
                value={f.amount}
                onChange={set('amount')}
                inputMode="decimal"
                placeholder={kind === 'PERCENT' ? '20' : '10,00'}
                className={`${FIELD} min-w-0 flex-1`}
                required
                aria-label="Valor do desconto"
              />
              <span className={`${FIELD} flex w-12 shrink-0 items-center justify-center text-slate-500`}>{kind === 'PERCENT' ? '%' : 'R$'}</span>
            </div>
          </div>
        )}
        <label className={LABEL}>
          {free ? 'Quantos meses grátis' : 'Por quanto tempo'}
          <select value={f.months} onChange={set('months')} className={FULL}>
            <option value="1">{free ? '1 mês' : 'Só o primeiro mês'}</option>
            <option value="2">{free ? '2 meses' : '2 primeiros meses'}</option>
            <option value="3">{free ? '3 meses' : '3 primeiros meses'}</option>
            <option value="6">{free ? '6 meses' : '6 primeiros meses'}</option>
            <option value="12">{free ? '12 meses' : '12 primeiros meses'}</option>
            <option value="">{free ? 'Para sempre' : 'Todo mês (para sempre)'}</option>
          </select>
        </label>
        <label className={LABEL}>
          Plano
          <select value={f.plan} onChange={set('plan')} className={FULL}>
            <option value="">Qualquer plano</option>
            {PLANS.map((p) => (
              <option key={p.id} value={p.id}>
                Só {p.name}
              </option>
            ))}
          </select>
        </label>
        <label className={LABEL}>
          <span>
            Limite de usos <span className="font-normal text-slate-500">(vazio = sem limite)</span>
          </span>
          <input value={f.maxUses} onChange={set('maxUses')} inputMode="numeric" placeholder="100" className={FULL} />
        </label>
        <label className={LABEL}>
          <span>
            Vale até <span className="font-normal text-slate-500">(vazio = sem prazo)</span>
          </span>
          <input type="date" value={f.expiresOn} onChange={set('expiresOn')} className={FULL} />
        </label>
        <label className={`${LABEL} sm:col-span-2`}>
          <span>
            Anotação <span className="font-normal text-slate-500">(só você vê)</span>
          </span>
          <input value={f.note} onChange={set('note')} maxLength={120} placeholder="Ex.: parceria com influenciadora X" className={FULL} />
        </label>
      </div>

      <div className="mt-5 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <p className="text-sm text-slate-600">
          {free ? (
            <>
              {couponLabel({ kind, amount: 0, months })}: a pessoa entra sem CPF e sem pagar
              {months !== null && (
                <>
                  ; depois paga o preço cheio (
                  {PLANS.filter((p) => !f.plan || p.id === f.plan)
                    .map((p) => `${p.name} ${brl(p.price)}`)
                    .join(' · ')}
                  )
                </>
              )}
              .
            </>
          ) : valid ? (
            <>
              {couponLabel({ kind, amount, months })}:{' '}
              {PLANS.filter((p) => !f.plan || p.id === f.plan)
                .map((p) => `${p.name} ${brl(p.price)} → ${brl(discounted(p.price, { kind, amount }))}`)
                .join(' · ')}
            </>
          ) : (
            'Preencha o desconto para ver o valor final.'
          )}
        </p>
        <button type="submit" disabled={pending} className="btn-primary h-10 min-h-0 shrink-0 px-5 text-sm disabled:opacity-70">
          {pending && <Loader2 className="h-4 w-4 animate-spin" aria-hidden />}
          Criar cupom
        </button>
      </div>
      {msg && (
        <p role="status" className={`mt-3 text-sm ${msg.ok ? 'text-emerald-700' : 'text-red-600'}`}>
          {msg.text}
        </p>
      )}
    </form>
  );
}
