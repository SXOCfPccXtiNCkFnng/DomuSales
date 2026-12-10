import { PageHeader } from '@/components/painel/ui';
import { ActionButton } from '@/components/interno/ActionButton';
import CouponForm from '@/components/interno/CouponForm';
import { Empty, TD, TH } from '@/components/interno/ui';
import { deleteCouponAction, setCouponActiveAction } from '@/lib/interno/actions';
import { requireAdmin } from '@/lib/interno/guard';
import { fmtDate, int } from '@/lib/interno/queries';
import { billingEnabled } from '@/lib/billing/asaas';
import { couponLabel } from '@/lib/billing/rules';
import type { CouponRow } from '@/lib/billing/coupons';
import { planById } from '@/lib/plans';
import type { Plan } from '@/lib/auth/rules';
import { SITE_URL } from '@/lib/seo';

const day = (iso: string) => iso.split('-').reverse().join('/');

export default async function InternoCupons() {
  const { db } = await requireAdmin();
  const today = new Date().toISOString().slice(0, 10);
  const [{ data, error }, { data: subs }] = await Promise.all([
    db.from('coupons').select('*').order('created_at', { ascending: false }).returns<CouponRow[]>(),
    db.from('subscriptions').select('coupon_code, paid_until, status').not('coupon_code', 'is', null),
  ]);
  const used = new Map<string, { paid: number; active: number }>();
  for (const s of subs ?? []) {
    const u = used.get(s.coupon_code) ?? { paid: 0, active: 0 };
    // Meses grátis contam como uso desde a ativação (mesmo sem data, quando é para sempre).
    if (s.paid_until || s.status === 'FREE') u.paid++;
    if (s.status === 'ACTIVE' || (s.status === 'FREE' && (!s.paid_until || s.paid_until >= today))) u.active++;
    used.set(s.coupon_code, u);
  }
  const coupons = data ?? [];

  return (
    <>
      <PageHeader title="Cupons" subtitle="Desconto ou meses grátis na assinatura. A pessoa digita o cupom na tela de pagamento ou entra pelo link do cupom." />
      {!billingEnabled() && (
        <div role="note" className="mb-6 rounded-lg border border-amber-200 bg-amber-50 px-4 py-3 text-sm text-amber-900">
          A cobrança ainda está desligada (sem ASAAS_API_KEY). Dá para criar os cupons agora; eles passam a valer quando o Asaas for ligado.
        </div>
      )}
      {error && (
        <div role="alert" className="mb-6 rounded-lg border border-amber-200 bg-amber-50 px-4 py-3 text-sm text-amber-900">
          Falta rodar a migração <code className="font-mono text-[13px]">supabase/migrations/0010_billing.sql</code> no Supabase (SQL Editor).
        </div>
      )}

      <CouponForm />

      <div className="panel mt-6 overflow-x-auto">
        {coupons.length === 0 ? (
          <Empty>Nenhum cupom ainda.</Empty>
        ) : (
          <table className="w-full text-sm">
            <thead className="border-b border-slate-100">
              <tr>
                <th className={TH}>Cupom</th>
                <th className={TH}>Desconto</th>
                <th className={TH}>Plano</th>
                <th className={`${TH} text-right`}>Usos</th>
                <th className={TH}>Vale até</th>
                <th className={TH}>Situação</th>
                <th className={TH}>
                  <span className="sr-only">Ações</span>
                </th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {coupons.map((c) => {
                const u = used.get(c.code) ?? { paid: 0, active: 0 };
                const expired = Boolean(c.expires_on && c.expires_on < today);
                const full = c.max_uses !== null && u.paid >= c.max_uses;
                const status = !c.active ? 'Pausado' : expired ? 'Vencido' : full ? 'Esgotado' : 'Valendo';
                const tone = status === 'Valendo' ? 'bg-emerald-50 text-emerald-700' : 'bg-slate-100 text-slate-600';
                return (
                  <tr key={c.code} className="hover:bg-slate-50/60">
                    <td className={TD}>
                      <p className="font-mono font-semibold text-domu-navy">{c.code}</p>
                      <p className="text-xs text-slate-500">
                        {SITE_URL.replace(/^https?:\/\//, '')}/cadastro?cupom={c.code}
                      </p>
                      {c.note && <p className="text-xs text-slate-400">{c.note}</p>}
                    </td>
                    <td className={TD}>{couponLabel({ kind: c.kind, amount: Number(c.amount), months: c.months })}</td>
                    <td className={TD}>{c.plan ? planById(c.plan as Plan).name : 'Qualquer'}</td>
                    <td className={`${TD} text-right tabular-nums`}>
                      {int(u.paid)}
                      {c.max_uses !== null && <span className="text-slate-400"> / {int(c.max_uses)}</span>}
                      {u.active > 0 && <p className="text-xs text-slate-400">{int(u.active)} em dia</p>}
                    </td>
                    <td className={`${TD} text-slate-600`}>{c.expires_on ? day(c.expires_on) : 'Sem prazo'}</td>
                    <td className={TD}>
                      <span className={`inline-block rounded-md px-1.5 py-0.5 text-[11px] font-semibold ${tone}`}>{status}</span>
                      <p className="mt-1 text-xs text-slate-400">Criado em {fmtDate(c.created_at)}</p>
                    </td>
                    <td className={TD}>
                      <div className="flex flex-wrap gap-2">
                        <ActionButton action={setCouponActiveAction.bind(null, c.code, !c.active)} label={c.active ? 'Pausar' : 'Liberar'} />
                        {u.paid === 0 && !used.has(c.code) && (
                          <ActionButton action={deleteCouponAction.bind(null, c.code)} label="Apagar" tone="danger" confirm={`Apagar o cupom ${c.code}?`} />
                        )}
                      </div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        )}
      </div>
    </>
  );
}
