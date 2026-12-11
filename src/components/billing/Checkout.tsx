'use client';

import { useEffect, useRef, useState, useTransition } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { Check, Copy, CreditCard, ExternalLink, Loader2, QrCode, ShieldCheck, X } from 'lucide-react';
import { Logo } from '@/components/brand';
import type { Plan } from '@/lib/auth/rules';
import { PLANS, planById, priceFor, yearlyPerMonth, type BillingCycle } from '@/lib/plans';
import { brl } from '@/lib/demo';
import { checkPaymentAction, openInvoiceAction, previewCouponAction, redeemFreeCouponAction, startCheckoutAction, type CheckoutResult } from '@/lib/billing/actions';
import { discounted, formatCpfCnpj, GUARANTEE_DAYS, normalizeCode, validCpfCnpj, type CouponTerms } from '@/lib/billing/rules';

type Method = 'PIX' | 'CREDIT_CARD';
type Ready = Extract<CheckoutResult, { ok: true }>;

/**
 * Tela de pagamento: escolhe o plano, informa CPF e paga por Pix (QR na tela) ou cartão
 * (página segura do Asaas, em outra aba). A tela confere sozinha e abre o painel quando cai.
 */
export default function Checkout({
  firstName,
  initialPlan,
  initialMethod,
  initialDoc,
  initialCoupon = '',
  mode,
  freeUntil = null,
  initialCycle = 'MONTHLY',
}: {
  firstName: string;
  initialPlan: Plan;
  initialMethod: Method;
  initialDoc: string;
  initialCoupon?: string;
  mode: 'new' | 'overdue' | 'again' | 'free';
  /** Nos meses grátis: data em que acabam (a 1ª cobrança vence nela). */
  freeUntil?: string | null;
  initialCycle?: BillingCycle;
}) {
  const router = useRouter();
  const [plan, setPlan] = useState<Plan>(initialPlan);
  const [method, setMethod] = useState<Method>(initialMethod);
  const [cycle, setCycle] = useState<BillingCycle>(initialCycle);
  const [doc, setDoc] = useState(initialDoc);
  const [error, setError] = useState<string | null>(null);
  const [ready, setReady] = useState<Ready | null>(null);
  const [paid, setPaid] = useState(false);
  const [freed, setFreed] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);
  const [pending, start] = useTransition();
  const [couponOpen, setCouponOpen] = useState(Boolean(initialCoupon));
  const [couponCode, setCouponCode] = useState(initialCoupon);
  const [coupon, setCoupon] = useState<{ terms: CouponTerms; label: string } | null>(null);
  const [couponErr, setCouponErr] = useState<string | null>(null);
  const [applying, startApply] = useTransition();
  const timer = useRef<ReturnType<typeof setInterval> | null>(null);

  // Com a cobrança na tela, pergunta a cada 5 s se já caiu.
  useEffect(() => {
    if (!ready || paid) return;
    timer.current = setInterval(async () => {
      const r = await checkPaymentAction();
      if (r.paid) {
        setPaid(true);
        if (timer.current) clearInterval(timer.current);
        setTimeout(() => router.push('/painel'), 1800);
      }
    }, 5000);
    return () => {
      if (timer.current) clearInterval(timer.current);
    };
  }, [ready, paid, router]);

  const show = (r: CheckoutResult) => {
    if (!r.ok) return setError(r.error);
    setReady(r);
    if (r.method === 'CREDIT_CARD') window.open(r.invoiceUrl, '_blank', 'noopener');
  };

  const pay = () => {
    setError(null);
    if (!validCpfCnpj(doc)) return setError('Confira o CPF (ou CNPJ): o número não está certo.');
    start(async () => show(await startCheckoutAction({ plan, cpfCnpj: doc, method, cycle, coupon: couponFits ? coupon?.terms.code : undefined })));
  };

  const applyCoupon = (code: string) => {
    setCouponErr(null);
    if (!normalizeCode(code)) return setCouponErr('Digite o cupom.');
    startApply(async () => {
      const r = await previewCouponAction({ code, plan });
      if (r.ok) setCoupon({ terms: r.coupon, label: r.label });
      else {
        setCoupon(null);
        setCouponErr(r.error);
      }
    });
  };

  // Cupom vindo do link (?cupom=): confere sozinho ao abrir.
  const autoApplied = useRef(false);
  useEffect(() => {
    if (initialCoupon && !autoApplied.current && mode !== 'overdue') {
      autoApplied.current = true;
      applyCoupon(initialCoupon);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Cupom de meses grátis: libera sem CPF nem pagamento.
  const activateFree = () => {
    if (!coupon) return;
    setError(null);
    start(async () => {
      const r = await redeemFreeCouponAction({ code: coupon.terms.code, plan });
      if (!r.ok) return setError(r.error);
      setFreed(r.message);
      setTimeout(() => router.push('/painel'), 1800);
    });
  };

  const payOpen = () => {
    setError(null);
    start(async () => show(await openInvoiceAction()));
  };

  const copy = async (text: string) => {
    try {
      await navigator.clipboard.writeText(text);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      setCopied(false);
    }
  };

  const chosen = planById(plan);
  const yearly = cycle === 'YEARLY';
  // Cupom de desconto vale só no mensal (o anual já tem 2 meses de graça); o de meses grátis vale sempre.
  const couponPlanOk = Boolean(coupon && (!coupon.terms.plan || coupon.terms.plan === plan));
  const isFree = Boolean(coupon && couponPlanOk && coupon.terms.kind === 'FREE');
  const couponFits = couponPlanOk && (!yearly || isFree);
  const price = coupon && couponFits && !yearly ? discounted(chosen.price, coupon.terms) : priceFor(chosen, cycle);
  const freeDate = freeUntil ? new Date(`${freeUntil}T12:00:00`).toLocaleDateString('pt-BR') : null;
  const title =
    mode === 'overdue' ? (
      <>
        Seu pagamento <span className="font-serif font-normal italic text-domu-blue">está em aberto.</span>
      </>
    ) : mode === 'free' ? (
      <>
        Deixe a assinatura <span className="font-serif font-normal italic text-domu-blue">pronta.</span>
      </>
    ) : mode === 'again' ? (
      <>
        Que bom te ver <span className="font-serif font-normal italic text-domu-blue">de volta.</span>
      </>
    ) : (
      <>
        Falta só <span className="font-serif font-normal italic text-domu-blue">o pagamento.</span>
      </>
    );

  return (
    <div className="min-h-screen bg-domu-paper">
      <div className="mx-auto flex min-h-screen w-full max-w-xl flex-col px-5 py-6 sm:px-8">
        <Logo href="/" />
        <div className="flex flex-1 flex-col justify-center py-10">
          {freed ? (
            <div className="panel p-8 text-center">
              <span className="mx-auto flex h-12 w-12 items-center justify-center rounded-lg bg-emerald-50 text-emerald-600">
                <Check className="h-6 w-6" aria-hidden />
              </span>
              <h1 className="mt-4 font-display text-2xl font-extrabold text-domu-navy">Cupom ativado</h1>
              <p className="mt-2 text-slate-600">{freed} Abrindo o seu painel…</p>
            </div>
          ) : paid ? (
            <div className="panel p-8 text-center">
              <span className="mx-auto flex h-12 w-12 items-center justify-center rounded-lg bg-emerald-50 text-emerald-600">
                <Check className="h-6 w-6" aria-hidden />
              </span>
              <h1 className="mt-4 font-display text-2xl font-extrabold text-domu-navy">Pagamento confirmado</h1>
              <p className="mt-2 text-slate-600">Abrindo o seu painel…</p>
            </div>
          ) : ready ? (
            <div className="panel p-6 sm:p-8">
              <p className="text-xs font-semibold uppercase tracking-[.14em] text-domu-blue">Plano {chosen.name}</p>
              <h1 className="mt-2 font-display text-2xl font-extrabold text-domu-navy">
                {ready.method === 'PIX' ? 'Pague com Pix' : 'Pague com cartão'} <span className="font-serif font-normal italic text-domu-blue">{brl(ready.value)}</span>
              </h1>
              {ready.method === 'PIX' ? (
                <>
                  <p className="mt-2 text-sm text-slate-600">Abra o app do seu banco, escolha Pix e leia o QR Code, ou use o copia e cola.</p>
                  {ready.pix.image && (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img
                      src={`data:image/png;base64,${ready.pix.image}`}
                      alt="QR Code do Pix"
                      width={220}
                      height={220}
                      className="mx-auto mt-6 rounded-lg bg-white p-2 ring-1 ring-slate-200"
                    />
                  )}
                  <div className="mt-5 rounded-lg bg-slate-50 p-3">
                    <p className="break-all font-mono text-[11px] leading-relaxed text-slate-600">{ready.pix.payload}</p>
                  </div>
                  <button type="button" onClick={() => copy(ready.pix.payload)} className="btn-dark mt-3 h-11 min-h-0 w-full text-sm">
                    {copied ? <Check className="h-4 w-4" aria-hidden /> : <Copy className="h-4 w-4" aria-hidden />}
                    {copied ? 'Código copiado' : 'Copiar código Pix'}
                  </button>
                </>
              ) : (
                <>
                  <p className="mt-2 text-sm text-slate-600">Abrimos a página segura de pagamento do Asaas em outra aba. Os dados do cartão ficam só lá, não passam pela Domu.</p>
                  <a href={ready.invoiceUrl} target="_blank" rel="noopener noreferrer" className="btn-primary mt-5 h-11 min-h-0 w-full text-sm">
                    Abrir página do cartão <ExternalLink className="h-4 w-4" aria-hidden />
                  </a>
                </>
              )}
              <p className="mt-5 flex items-center justify-center gap-2 text-sm text-slate-500" role="status" aria-live="polite">
                <Loader2 className="h-4 w-4 animate-spin" aria-hidden /> Esperando a confirmação. Esta tela atualiza sozinha.
              </p>
              <button type="button" onClick={() => setReady(null)} className="mt-4 w-full text-center text-[13px] font-medium text-slate-500 hover:text-domu-navy">
                Voltar e trocar a forma de pagamento
              </button>
            </div>
          ) : (
            <>
              <p className="text-xs font-semibold uppercase tracking-[.14em] text-domu-blue">{firstName ? `Oi, ${firstName}` : 'Assinatura'}</p>
              <h1 className="mt-3 font-display text-[2rem] font-extrabold leading-[1.1] tracking-[-0.03em] text-domu-navy">{title}</h1>
              <p className="mt-3 text-[15px] leading-relaxed text-slate-600">
                {mode === 'overdue'
                  ? 'Pague a cobrança em aberto para continuar usando o painel. Suas lojas e produtos estão guardados.'
                  : mode === 'free' && freeDate
                    ? `Você está nos meses grátis até ${freeDate}. A primeira cobrança só vence nesse dia, e o painel segue sem parar.`
                    : `Sem fidelidade. Não gostou? Cancele em até ${GUARANTEE_DAYS} dias do primeiro pagamento e devolvemos o valor.`}
              </p>

              {mode === 'overdue' ? (
                <div className="mt-8 grid gap-3">
                  <button type="button" onClick={payOpen} disabled={pending} className="btn-primary h-12 w-full text-[15px] disabled:opacity-70">
                    {pending && <Loader2 className="h-4 w-4 animate-spin" aria-hidden />}
                    {pending ? 'Abrindo…' : 'Pagar a cobrança em aberto'}
                  </button>
                </div>
              ) : (
                <div className="mt-8 grid gap-5">
                  {!isFree && (
                    <div className="grid grid-cols-2 gap-1 rounded-lg bg-slate-100 p-1" role="group" aria-label="Como pagar">
                      {(
                        [
                          { id: 'MONTHLY', label: 'Mensal', hint: null },
                          { id: 'YEARLY', label: 'Anual', hint: '2 meses grátis' },
                        ] as const
                      ).map((c) => (
                        <button
                          key={c.id}
                          type="button"
                          onClick={() => setCycle(c.id)}
                          aria-pressed={cycle === c.id}
                          className={`flex h-10 items-center justify-center gap-2 rounded-md text-sm font-semibold transition ${cycle === c.id ? 'bg-white text-domu-navy shadow-sm' : 'text-slate-500 hover:text-domu-navy'}`}
                        >
                          {c.label}
                          {c.hint && <span className="rounded bg-emerald-100 px-1.5 py-0.5 text-[10px] font-bold text-emerald-800">{c.hint}</span>}
                        </button>
                      ))}
                    </div>
                  )}

                  <fieldset>
                    <legend className="text-sm font-semibold text-domu-navy">Plano</legend>
                    <div className="mt-2 grid gap-2 sm:grid-cols-3">
                      {PLANS.map((p) => (
                        <button
                          key={p.id}
                          type="button"
                          onClick={() => setPlan(p.id)}
                          aria-pressed={plan === p.id}
                          className={`rounded-lg p-4 text-left transition ${plan === p.id ? 'bg-white ring-2 ring-domu-blue' : 'bg-white/70 ring-1 ring-slate-200 hover:ring-slate-300'}`}
                        >
                          <p className="font-serif text-lg italic text-domu-navy">{p.name}</p>
                          <p className="mt-1 font-display text-xl font-extrabold text-domu-navy">
                            {brl(yearly && !isFree ? yearlyPerMonth(p) : p.price)}
                            <span className="ml-1 text-xs font-medium text-slate-500">/mês</span>
                          </p>
                          {yearly && !isFree && <p className="text-[11px] text-slate-500">{brl(p.yearly)} por ano</p>}
                        </button>
                      ))}
                    </div>
                  </fieldset>

                  {!isFree && (
                    <label className="grid gap-1.5 text-sm font-semibold text-domu-navy">
                      CPF (ou CNPJ)
                      <input
                        value={doc}
                        onChange={(e) => setDoc(formatCpfCnpj(e.target.value))}
                        inputMode="numeric"
                        autoComplete="off"
                        placeholder="000.000.000-00"
                        className="h-11 rounded-md border border-slate-200 bg-white px-3 text-[15px] font-normal text-domu-ink outline-none focus:border-domu-blue focus:ring-2 focus:ring-domu-blue/20"
                      />
                      <span className="text-xs font-normal text-slate-500">Exigido para emitir a cobrança. Fica guardado com segurança.</span>
                    </label>
                  )}

                  {!isFree && (
                    <fieldset>
                      <legend className="text-sm font-semibold text-domu-navy">Forma de pagamento</legend>
                      <div className="mt-2 grid grid-cols-2 gap-2">
                        {(
                          [
                            { id: 'PIX', label: 'Pix', hint: 'Na hora', Icon: QrCode },
                            { id: 'CREDIT_CARD', label: 'Cartão', hint: 'Renova sozinho', Icon: CreditCard },
                          ] as const
                        ).map(({ id, label, hint, Icon }) => (
                          <button
                            key={id}
                            type="button"
                            onClick={() => setMethod(id)}
                            aria-pressed={method === id}
                            className={`flex items-center gap-3 rounded-lg p-3.5 text-left transition ${method === id ? 'bg-white ring-2 ring-domu-blue' : 'bg-white/70 ring-1 ring-slate-200 hover:ring-slate-300'}`}
                          >
                            <Icon className="h-5 w-5 text-domu-blue" aria-hidden />
                            <span>
                              <span className="block text-sm font-semibold text-domu-navy">{label}</span>
                              <span className="block text-xs text-slate-500">{hint}</span>
                            </span>
                          </button>
                        ))}
                      </div>
                    </fieldset>
                  )}

                  <div>
                    {coupon ? (
                      <div className="flex items-start justify-between gap-3 rounded-lg bg-emerald-50 px-3.5 py-3 ring-1 ring-emerald-200">
                        <div className="text-sm">
                          <p className="font-semibold text-emerald-800">
                            Cupom <span className="font-mono">{coupon.terms.code}</span>
                          </p>
                          {isFree ? (
                            <p className="mt-0.5 text-emerald-700">
                              {coupon.label} no plano {chosen.name}
                              {coupon.terms.months !== null && <>, depois {brl(chosen.price)}/mês</>}. Não precisa de CPF nem cartão agora.
                            </p>
                          ) : yearly && couponPlanOk ? (
                            <p className="mt-0.5 text-amber-700">O cupom vale só no mensal. O anual já sai com 2 meses de graça.</p>
                          ) : couponFits ? (
                            <p className="mt-0.5 text-emerald-700">
                              {coupon.label}: {brl(price)}/mês{coupon.terms.months !== null && <>, depois {brl(chosen.price)}</>}.
                            </p>
                          ) : (
                            <p className="mt-0.5 text-amber-700">Vale só para o plano {planById(coupon.terms.plan as Plan).name}. Troque o plano para usar.</p>
                          )}
                        </div>
                        <button
                          type="button"
                          onClick={() => {
                            setCoupon(null);
                            setCouponCode('');
                          }}
                          aria-label="Tirar o cupom"
                          className="rounded-md p-1 text-emerald-700 hover:bg-emerald-100"
                        >
                          <X className="h-4 w-4" aria-hidden />
                        </button>
                      </div>
                    ) : couponOpen ? (
                      <div>
                        <label htmlFor="cupom" className="text-sm font-semibold text-domu-navy">
                          Cupom
                        </label>
                        <div className="mt-1.5 flex gap-2">
                          <input
                            id="cupom"
                            value={couponCode}
                            onChange={(e) => setCouponCode(normalizeCode(e.target.value))}
                            onKeyDown={(e) => {
                              if (e.key === 'Enter') {
                                e.preventDefault();
                                applyCoupon(couponCode);
                              }
                            }}
                            autoComplete="off"
                            autoCapitalize="characters"
                            placeholder="EX: BEMVINDO"
                            className="h-11 min-w-0 flex-1 rounded-md border border-slate-200 bg-white px-3 font-mono text-[15px] uppercase text-domu-ink outline-none focus:border-domu-blue focus:ring-2 focus:ring-domu-blue/20"
                          />
                          <button type="button" onClick={() => applyCoupon(couponCode)} disabled={applying} className="btn-dark h-11 min-h-0 px-4 text-sm disabled:opacity-70">
                            {applying ? <Loader2 className="h-4 w-4 animate-spin" aria-hidden /> : 'Aplicar'}
                          </button>
                        </div>
                        {couponErr && (
                          <p role="alert" className="mt-1.5 text-xs text-red-600">
                            {couponErr}
                          </p>
                        )}
                      </div>
                    ) : (
                      <button type="button" onClick={() => setCouponOpen(true)} className="text-[13px] font-semibold text-domu-blue hover:underline">
                        Tenho um cupom
                      </button>
                    )}
                  </div>

                  {isFree ? (
                    <button type="button" onClick={activateFree} disabled={pending} className="btn-primary h-12 w-full text-[15px] disabled:opacity-70">
                      {pending && <Loader2 className="h-4 w-4 animate-spin" aria-hidden />}
                      {pending ? 'Ativando…' : `Ativar ${coupon!.label.toLowerCase()}`}
                    </button>
                  ) : (
                    <button type="button" onClick={pay} disabled={pending} className="btn-primary h-12 w-full text-[15px] disabled:opacity-70">
                      {pending && <Loader2 className="h-4 w-4 animate-spin" aria-hidden />}
                      {pending ? 'Gerando a cobrança…' : method === 'PIX' ? `Gerar Pix de ${brl(price)}` : `Pagar ${brl(price)} no cartão`}
                      {!pending && yearly && <span className="font-normal opacity-80">· 1 ano</span>}
                    </button>
                  )}
                </div>
              )}

              {error && (
                <p role="alert" className="mt-4 rounded-lg border border-red-200 bg-red-50 px-3.5 py-2.5 text-sm text-red-700">
                  {error}
                </p>
              )}
              <p className="mt-6 flex items-center justify-center gap-1.5 text-center text-xs text-slate-500">
                <ShieldCheck className="h-3.5 w-3.5" aria-hidden /> Pagamento processado pelo Asaas.{' '}
                <Link href="/termos" className="font-medium text-domu-blue hover:underline">
                  Termos de uso
                </Link>
              </p>
            </>
          )}
        </div>
      </div>
    </div>
  );
}
