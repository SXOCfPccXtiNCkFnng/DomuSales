'use client';

import { useEffect, useRef, useState, useTransition } from 'react';
import Link from 'next/link';
import { ArrowUpRight, Check, Download, Laptop, Loader2, LogOut, Smartphone, X } from 'lucide-react';
import { useRouter } from 'next/navigation';
import {
  changeEmailAction,
  changePasswordAction,
  changePlanAction,
  deleteAccountAction,
  endOtherSessionsAction,
  exportDataAction,
  savePreferencesAction,
  signOutAction,
  updateProfileAction,
  type Result,
} from '@/lib/account/actions';
import { DELETE_WORD, PREFERENCE_ITEMS, type Preferences } from '@/lib/account/rules';
import type { SettingsData } from '@/lib/account/queries';
import type { Integration } from '@/lib/account/integrations';
import { passwordChecks, type Plan } from '@/lib/auth/rules';
import { PLANS, planById, storesLimit } from '@/lib/plans';
import { brl } from '@/lib/demo';
import { cancelSubscriptionAction, guaranteeInfoAction } from '@/lib/billing/actions';
import { GUARANTEE_DAYS, METHOD_LABEL, STATUS_LABEL } from '@/lib/billing/rules';

const input =
  'h-11 w-full rounded-md bg-white px-3 text-[15px] text-domu-ink outline-none ring-1 ring-slate-300 transition placeholder:text-slate-400 focus:ring-2 focus:ring-domu-blue aria-[invalid=true]:ring-red-400 disabled:bg-slate-50 disabled:text-slate-500';

const SECTIONS = [
  { id: 'perfil', label: 'Perfil' },
  { id: 'seguranca', label: 'Segurança' },
  { id: 'plano', label: 'Plano' },
  { id: 'avisos', label: 'Avisos' },
  { id: 'conexoes', label: 'Conexões' },
  { id: 'dados', label: 'Seus dados' },
];

const date = (iso: string | null) => {
  if (!iso) return '';
  const d = new Date(iso);
  const m = ['jan', 'fev', 'mar', 'abr', 'mai', 'jun', 'jul', 'ago', 'set', 'out', 'nov', 'dez'][d.getMonth()];
  return `${d.getDate()} de ${m} de ${d.getFullYear()}`;
};

export default function SettingsView({ data, storeCount, integrations = [] }: { data: SettingsData; storeCount: number; integrations?: Integration[] }) {
  const [active, setActive] = useState('perfil');

  // Marca no menu a parte que está na tela.
  useEffect(() => {
    const els = SECTIONS.map((s) => document.getElementById(s.id)).filter((e): e is HTMLElement => Boolean(e));
    const io = new IntersectionObserver((entries) => entries.forEach((e) => e.isIntersecting && setActive(e.target.id)), { rootMargin: '-30% 0px -60% 0px' });
    els.forEach((e) => io.observe(e));
    return () => io.disconnect();
  }, []);

  return (
    <div className="grid gap-6 xl:grid-cols-[200px_minmax(0,1fr)] xl:gap-10">
      <nav
        aria-label="Partes das configurações"
        className="-mx-1 flex gap-1 overflow-x-auto pb-1 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden xl:sticky xl:top-8 xl:mx-0 xl:flex-col xl:self-start xl:overflow-visible"
      >
        {SECTIONS.map((s) => (
          <a
            key={s.id}
            href={`#${s.id}`}
            aria-current={active === s.id ? 'true' : undefined}
            className={`flex min-h-[40px] shrink-0 items-center rounded-md px-3 text-sm font-medium transition ${
              active === s.id ? 'bg-white text-domu-navy shadow-[0_1px_2px_rgb(15_23_42/0.06)]' : 'text-slate-500 hover:bg-white/60 hover:text-domu-navy'
            }`}
          >
            {s.label}
          </a>
        ))}
      </nav>

      <div className="grid min-w-0 gap-5">
        {data.demo && (
          <p className="rounded-md bg-amber-50 px-4 py-3 text-sm text-amber-800">
            Modo demonstração: dá para testar tudo aqui, mas nada é gravado. Com o banco ligado, as mudanças valem de verdade.
          </p>
        )}
        <Profile data={data} />
        <Security data={data} />
        <PlanSection data={data} storeCount={storeCount} />
        <Notices data={data} />
        <Connections plan={data.plan} integrations={integrations} />
        <YourData />
      </div>
    </div>
  );
}

/* ---------- Peças ---------- */

function Section({ id, title, text, children }: { id: string; title: string; text: string; children: React.ReactNode }) {
  return (
    <section id={id} className="panel scroll-mt-6 grid gap-6 p-5 sm:p-7 lg:grid-cols-[minmax(0,260px)_minmax(0,1fr)] lg:gap-10">
      <div>
        <h2 className="font-display text-lg font-bold text-domu-navy">{title}</h2>
        <p className="mt-1 text-sm leading-relaxed text-slate-500">{text}</p>
      </div>
      <div className="min-w-0">{children}</div>
    </section>
  );
}

function Field({ id, label, error, hint, children }: { id: string; label: string; error?: string; hint?: string; children: React.ReactNode }) {
  return (
    <div className="grid content-start gap-1.5">
      <label htmlFor={id} className="text-sm font-medium text-slate-700">
        {label}
      </label>
      {children}
      {error ? <p className="text-[13px] text-red-600">{error}</p> : hint ? <p className="text-[13px] text-slate-500">{hint}</p> : null}
    </div>
  );
}

/** Mensagem depois de salvar (some sozinha). */
function useFeedback() {
  const [msg, setMsg] = useState<{ ok: boolean; text: string } | null>(null);
  const t = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);
  const show = (ok: boolean, text: string) => {
    setMsg({ ok, text });
    clearTimeout(t.current);
    t.current = setTimeout(() => setMsg(null), 4000);
  };
  const node = msg ? (
    <p role="status" className={`inline-flex items-center gap-1.5 text-[13px] ${msg.ok ? 'text-emerald-700' : 'text-red-600'}`}>
      {msg.ok ? <Check className="h-4 w-4" aria-hidden /> : <X className="h-4 w-4" aria-hidden />} {msg.text}
    </p>
  ) : null;
  return { show, node };
}

/** Roda uma ação do servidor e espalha o resultado: erros por campo e mensagem. */
function useAction() {
  const [pending, start] = useTransition();
  const [errors, setErrors] = useState<Record<string, string>>({});
  const fb = useFeedback();
  const run = (fn: () => Promise<Result>, onOk?: () => void) =>
    start(async () => {
      const r = await fn();
      if (r.ok) {
        setErrors({});
        fb.show(true, r.message);
        onOk?.();
      } else {
        setErrors(r.errors);
        if (r.errors.form) fb.show(false, r.errors.form);
      }
    });
  return { pending, errors, setErrors, run, feedback: fb.node };
}

function SaveButton({ pending, children, tone = 'dark' }: { pending: boolean; children: React.ReactNode; tone?: 'dark' | 'danger' }) {
  return (
    <button type="submit" disabled={pending} className={`${tone === 'danger' ? 'btn bg-red-600 text-white hover:bg-red-700' : 'btn-dark'} h-11 min-h-0 disabled:opacity-60`}>
      {pending && <Loader2 className="h-4 w-4 animate-spin" aria-hidden />} {children}
    </button>
  );
}

/* ---------- Perfil ---------- */

function Profile({ data }: { data: SettingsData }) {
  const [name, setName] = useState(data.name);
  const [phone, setPhone] = useState(data.phone);
  const profile = useAction();
  const [emailOpen, setEmailOpen] = useState(false);
  const [email, setEmail] = useState('');
  const [pass, setPass] = useState('');
  const mail = useAction();
  const initials = name
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((w) => w[0])
    .join('')
    .toUpperCase();

  return (
    <Section id="perfil" title="Perfil" text="Seu nome aparece no painel. O WhatsApp é para a Domu Sales te avisar das vendas (não aparece nas lojas).">
      <form
        className="grid gap-4"
        noValidate
        onSubmit={(e) => {
          e.preventDefault();
          profile.run(() => updateProfileAction({ name, phone }));
        }}
      >
        <div className="flex items-center gap-4">
          <span className="flex h-14 w-14 items-center justify-center rounded-lg bg-domu-navy font-display text-lg font-bold text-white">{initials || '?'}</span>
          <div className="min-w-0">
            <p className="truncate font-semibold text-domu-navy">{name || 'Seu nome'}</p>
            <p className="truncate text-sm text-slate-500">{data.email}</p>
          </div>
        </div>
        <div className="grid gap-4 md:grid-cols-2">
          <Field id="cfg-name" label="Nome" error={profile.errors.name}>
            <input
              id="cfg-name"
              value={name}
              maxLength={120}
              onChange={(e) => setName(e.target.value)}
              autoComplete="name"
              aria-invalid={Boolean(profile.errors.name)}
              className={input}
            />
          </Field>
          <Field id="cfg-phone" label="WhatsApp (opcional)" error={profile.errors.phone} hint="Com DDD, ex.: (11) 98765-4321">
            <input
              id="cfg-phone"
              value={phone}
              onChange={(e) => setPhone(e.target.value)}
              inputMode="tel"
              autoComplete="tel"
              placeholder="(11) 98765-4321"
              aria-invalid={Boolean(profile.errors.phone)}
              className={input}
            />
          </Field>
        </div>
        <div className="flex flex-wrap items-center gap-3">
          <SaveButton pending={profile.pending}>Salvar perfil</SaveButton>
          {profile.feedback}
        </div>
      </form>

      <div className="mt-6 border-t border-slate-100 pt-5">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <p className="text-sm font-medium text-slate-700">E-mail de entrar</p>
            <p className="text-sm text-slate-500">{data.email}</p>
          </div>
          {!emailOpen && (
            <button type="button" onClick={() => setEmailOpen(true)} className="btn-ghost h-10 min-h-0">
              Trocar e-mail
            </button>
          )}
        </div>
        {emailOpen && (
          <form
            className="mt-4 grid gap-4 rounded-lg bg-slate-50 p-4"
            noValidate
            onSubmit={(e) => {
              e.preventDefault();
              mail.run(
                () => changeEmailAction({ email, password: pass }),
                () => {
                  setPass('');
                  setEmailOpen(false);
                },
              );
            }}
          >
            <div className="grid gap-4 md:grid-cols-2">
              <Field id="cfg-email" label="E-mail novo" error={mail.errors.email}>
                <input
                  id="cfg-email"
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  autoComplete="email"
                  aria-invalid={Boolean(mail.errors.email)}
                  className={input}
                />
              </Field>
              <Field id="cfg-email-pass" label="Sua senha atual" error={mail.errors.password}>
                <input
                  id="cfg-email-pass"
                  type="password"
                  value={pass}
                  onChange={(e) => setPass(e.target.value)}
                  autoComplete="current-password"
                  aria-invalid={Boolean(mail.errors.password)}
                  className={input}
                />
              </Field>
            </div>
            <div className="flex flex-wrap items-center gap-2">
              <SaveButton pending={mail.pending}>Trocar e-mail</SaveButton>
              <button type="button" onClick={() => (setEmailOpen(false), mail.setErrors({}))} className="btn h-11 min-h-0 px-4 text-slate-600 hover:bg-slate-100">
                Cancelar
              </button>
            </div>
          </form>
        )}
        {mail.feedback && <div className="mt-3">{mail.feedback}</div>}
      </div>
    </Section>
  );
}

/* ---------- Segurança ---------- */

function Security({ data }: { data: SettingsData }) {
  const [current, setCurrent] = useState('');
  const [next, setNext] = useState('');
  const [confirm, setConfirm] = useState('');
  const pw = useAction();
  const devices = useAction();
  const [sessions, setSessions] = useState(data.sessions);
  const others = sessions.filter((s) => !s.current).length;

  return (
    <Section id="seguranca" title="Segurança" text="Troque a senha quando quiser. Ao trocar, quem estiver conectado em outro aparelho precisa entrar de novo.">
      <form
        className="grid gap-4"
        noValidate
        onSubmit={(e) => {
          e.preventDefault();
          pw.run(
            () => changePasswordAction({ current, next, confirm }),
            () => {
              setCurrent('');
              setNext('');
              setConfirm('');
              setSessions((l) => l.filter((s) => s.current));
            },
          );
        }}
      >
        <Field id="cfg-pass" label="Senha atual" error={pw.errors.current}>
          <input
            id="cfg-pass"
            type="password"
            value={current}
            onChange={(e) => setCurrent(e.target.value)}
            autoComplete="current-password"
            aria-invalid={Boolean(pw.errors.current)}
            className={`${input} md:max-w-sm`}
          />
        </Field>
        <div className="grid gap-4 md:grid-cols-2">
          <Field id="cfg-new" label="Senha nova" error={pw.errors.next}>
            <input
              id="cfg-new"
              type="password"
              value={next}
              onChange={(e) => setNext(e.target.value)}
              autoComplete="new-password"
              aria-invalid={Boolean(pw.errors.next)}
              className={input}
            />
          </Field>
          <Field id="cfg-confirm" label="Repita a senha nova" error={pw.errors.confirm}>
            <input
              id="cfg-confirm"
              type="password"
              value={confirm}
              onChange={(e) => setConfirm(e.target.value)}
              autoComplete="new-password"
              aria-invalid={Boolean(pw.errors.confirm)}
              className={input}
            />
          </Field>
        </div>
        <ul className="flex flex-wrap gap-x-5 gap-y-1 text-[13px]">
          {passwordChecks(next).map((c) => (
            <li key={c.label} className={`inline-flex items-center gap-1.5 ${c.ok ? 'text-emerald-700' : 'text-slate-500'}`}>
              <Check className={`h-3.5 w-3.5 ${c.ok ? '' : 'opacity-30'}`} aria-hidden /> {c.label}
            </li>
          ))}
        </ul>
        <div className="flex flex-wrap items-center gap-3">
          <SaveButton pending={pw.pending}>Trocar senha</SaveButton>
          {pw.feedback}
        </div>
      </form>

      <div className="mt-6 border-t border-slate-100 pt-5">
        <p className="text-sm font-medium text-slate-700">Aparelhos conectados</p>
        <ul className="mt-3 divide-y divide-slate-100 rounded-lg bg-slate-50 px-4">
          {sessions.map((s) => {
            const Icon = /iPhone|Android/.test(s.device) ? Smartphone : Laptop;
            return (
              <li key={s.key} className="flex items-center gap-3 py-3">
                <Icon className="h-5 w-5 shrink-0 text-slate-400" aria-hidden />
                <div className="min-w-0 flex-1">
                  <p className="truncate text-sm font-medium text-slate-800">{s.device}</p>
                  <p className="text-xs text-slate-500">Desde {date(s.since)}</p>
                </div>
                {s.current && <span className="rounded-md bg-emerald-50 px-2 py-0.5 text-[11px] font-semibold text-emerald-700">Este aparelho</span>}
              </li>
            );
          })}
        </ul>
        <div className="mt-4 flex flex-wrap items-center gap-2">
          <button
            type="button"
            disabled={devices.pending || (!data.demo && others === 0)}
            onClick={() =>
              devices.run(
                () => endOtherSessionsAction(),
                () => setSessions((l) => l.filter((s) => s.current)),
              )
            }
            className="btn-ghost h-10 min-h-0 disabled:opacity-50"
          >
            {devices.pending && <Loader2 className="h-4 w-4 animate-spin" aria-hidden />} Sair dos outros aparelhos
          </button>
          <form action={signOutAction}>
            <button type="submit" className="btn h-10 min-h-0 px-4 text-slate-600 hover:bg-slate-100">
              <LogOut className="h-4 w-4" aria-hidden /> Sair desta conta
            </button>
          </form>
          {devices.feedback}
        </div>
      </div>
    </Section>
  );
}

/* ---------- Plano ---------- */

function PlanSection({ data, storeCount }: { data: SettingsData; storeCount: number }) {
  const router = useRouter();
  const [current, setCurrent] = useState<Plan>(data.plan);
  const [pendingPlan, setPendingPlan] = useState<Plan | null>(null);
  const [message, setMessage] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [pending, start] = useTransition();
  useEffect(() => setCurrent(data.plan), [data.plan]);
  const plan = planById(current);
  const productLimit = plan.products;

  const switchTo = (id: Plan) => {
    if (id === current || pending) return;
    setPendingPlan(id);
    setMessage(null);
    setError(null);
    start(async () => {
      const r = await changePlanAction({ plan: id });
      setPendingPlan(null);
      if (!r.ok) {
        setError(r.errors.form ?? 'Não deu para trocar o plano.');
        return;
      }
      setCurrent(id);
      setMessage(r.message);
      router.refresh();
    });
  };

  return (
    <Section
      id="plano"
      title="Plano"
      text={
        data.billing
          ? data.billing.cycle === 'YEARLY'
            ? 'Sua assinatura anual. Para trocar de plano no anual, fale com o suporte.'
            : 'Sua assinatura mensal. Trocar de plano libera os limites na hora; o novo valor vale a partir da próxima cobrança.'
          : 'Escolha o plano que combina com você. A troca libera os limites na hora.'
      }
    >
      <div className="rounded-lg bg-domu-navy p-5 text-white sm:p-6">
        <div className="flex flex-wrap items-end justify-between gap-3">
          <div>
            <p className="text-xs font-semibold uppercase tracking-[.16em] text-white/50">Seu plano</p>
            <p className="mt-1 font-display text-2xl font-extrabold tracking-tight">
              {plan.name} <span className="font-serif text-[1.15rem] font-normal italic text-white/75">{brl(plan.price)}/mês</span>
            </p>
            {data.createdAt && <p className="mt-1 text-sm text-white/55">Com a Domu Sales desde {date(data.createdAt)}</p>}
          </div>
        </div>
        <div className="mt-6 grid gap-5 sm:grid-cols-2">
          <Usage label="Lojas" used={storeCount} limit={storesLimit(plan)} />
          <Usage label="Produtos" used={data.counts.products} limit={productLimit} />
        </div>
      </div>

      <div className="mt-5 grid gap-3 md:grid-cols-2 2xl:grid-cols-3">
        {PLANS.map((p) => {
          const mine = p.id === current;
          const loading = pending && pendingPlan === p.id;
          return (
            <div key={p.id} className={`flex flex-col rounded-lg p-4 ${mine ? 'bg-domu-blue-soft ring-2 ring-domu-blue' : 'bg-slate-50'}`}>
              <div className="flex items-baseline justify-between gap-2">
                <p className="font-display font-bold text-domu-navy">{p.name}</p>
                <p className="text-sm font-semibold tabular-nums text-domu-navy">{brl(p.price)}/mês</p>
              </div>
              <ul className="mt-3 grid flex-1 gap-1.5 text-[13px] text-slate-600">
                {p.features.map((f) => (
                  <li key={f} className="flex gap-2">
                    <Check className="mt-0.5 h-3.5 w-3.5 shrink-0 text-domu-blue" aria-hidden /> {f}
                  </li>
                ))}
              </ul>
              {mine ? (
                <p className="mt-4 text-[13px] font-semibold text-domu-blue">Seu plano atual</p>
              ) : (
                <button type="button" onClick={() => switchTo(p.id)} disabled={pending} className="btn-primary mt-4 h-10 min-h-0 w-full text-[13px] disabled:opacity-60">
                  {loading && <Loader2 className="h-3.5 w-3.5 animate-spin" aria-hidden />}
                  {loading ? 'Trocando…' : `Mudar para o ${p.name}`}
                </button>
              )}
            </div>
          );
        })}
      </div>
      {error && (
        <p role="alert" className="mt-4 rounded-md border border-red-200 bg-red-50 px-3.5 py-2.5 text-sm text-red-700">
          {error}
        </p>
      )}
      {message && !error && (
        <p role="status" className="mt-4 rounded-md border border-emerald-200 bg-emerald-50 px-3.5 py-2.5 text-sm text-emerald-800">
          {message}
        </p>
      )}
      {data.billing ? <BillingBox billing={data.billing} /> : null}
    </Section>
  );
}

/** Assinatura no Asaas: situação, forma de pagamento, até quando está pago, pagar e cancelar. */
function BillingBox({ billing }: { billing: NonNullable<SettingsData['billing']> }) {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [word, setWord] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [message, setMessage] = useState<string | null>(null);
  const [pending, start] = useTransition();
  const [guarantee, setGuarantee] = useState<{ eligible: boolean; value: number | null } | null>(null);
  const until = billing.paidUntil ? new Date(`${billing.paidUntil}T12:00:00`).toLocaleDateString('pt-BR') : null;
  const today = new Date().toISOString().slice(0, 10);
  const covered = Boolean(billing.paidUntil && billing.paidUntil >= today);
  const late = billing.status === 'OVERDUE' || (billing.status === 'PENDING' && billing.openInvoice && !covered);
  const canceled = billing.status === 'CANCELED';
  const free = billing.status === 'FREE';

  if (free)
    return (
      <div className="mt-5 rounded-lg bg-slate-50 p-4">
        <dl className="grid gap-3 text-sm sm:grid-cols-3">
          <div>
            <dt className="text-xs text-slate-500">Situação</dt>
            <dd className="mt-0.5 font-semibold text-emerald-700">{STATUS_LABEL.FREE}</dd>
          </div>
          <div>
            <dt className="text-xs text-slate-500">Cupom</dt>
            <dd className="mt-0.5 font-mono font-semibold text-domu-navy">{billing.coupon ?? '—'}</dd>
          </div>
          <div>
            <dt className="text-xs text-slate-500">Grátis até</dt>
            <dd className="mt-0.5 font-semibold text-domu-navy">{until ?? 'Sem prazo'}</dd>
          </div>
        </dl>
        {until && (
          <div className="mt-4 flex flex-wrap items-center gap-3">
            <Link href="/assinatura" className="btn-primary h-10 min-h-0 text-[13px]">
              Deixar a assinatura pronta
            </Link>
            <p className="text-[13px] text-slate-500">A primeira cobrança só vence em {until}, quando acabam os meses grátis.</p>
          </div>
        )}
      </div>
    );

  const cancel = () => {
    setError(null);
    start(async () => {
      const r = await cancelSubscriptionAction({ confirm: word });
      if (!r.ok) return setError(r.error);
      setMessage(r.message);
      setOpen(false);
      router.refresh();
    });
  };

  return (
    <div className="mt-5 rounded-lg bg-slate-50 p-4">
      <dl className="grid gap-3 text-sm sm:grid-cols-3">
        <div>
          <dt className="text-xs text-slate-500">Situação</dt>
          <dd className={`mt-0.5 font-semibold ${late ? 'text-red-700' : canceled ? 'text-amber-700' : 'text-emerald-700'}`}>{STATUS_LABEL[billing.status] ?? billing.status}</dd>
        </div>
        <div>
          <dt className="text-xs text-slate-500">Forma de pagamento</dt>
          <dd className="mt-0.5 font-semibold text-domu-navy">
            {METHOD_LABEL[billing.method] ?? billing.method} · {brl(billing.value)}/{billing.cycle === 'YEARLY' ? 'ano' : 'mês'}
          </dd>
        </div>
        <div>
          <dt className="text-xs text-slate-500">{canceled ? 'Acesso até' : 'Pago até'}</dt>
          <dd className="mt-0.5 font-semibold text-domu-navy">{until ?? '—'}</dd>
        </div>
      </dl>
      <div className="mt-4 flex flex-wrap items-center gap-3">
        {(late || canceled) && (
          <Link href="/assinatura" className="btn-primary h-10 min-h-0 text-[13px]">
            {canceled ? 'Assinar de novo' : 'Pagar agora'}
          </Link>
        )}
        {!canceled && !open && (
          <button
            type="button"
            onClick={() => {
              setOpen(true);
              setGuarantee(null);
              guaranteeInfoAction()
                .then(setGuarantee)
                .catch(() => setGuarantee({ eligible: false, value: null }));
            }}
            className="text-[13px] font-semibold text-slate-500 hover:text-red-600"
          >
            Cancelar assinatura
          </button>
        )}
      </div>
      {open && (
        <div className="mt-4 rounded-lg bg-white p-4 ring-1 ring-red-200">
          {guarantee?.eligible ? (
            <p className="mb-3 rounded-md bg-emerald-50 px-3 py-2.5 text-sm text-emerald-800">
              Você está nos {GUARANTEE_DAYS} dias da garantia: ao cancelar, devolvemos {guarantee.value !== null ? brl(guarantee.value) : 'o valor pago'} e o acesso acaba na hora.
            </p>
          ) : (
            <p className="text-sm text-slate-700">
              A cobrança para
              {until ? (
                <>
                  {' '}
                  e você continua usando até <strong>{until}</strong>
                </>
              ) : null}
              . Suas lojas saem do painel depois disso, mas os dados ficam guardados se quiser voltar.
            </p>
          )}
          <label className="mt-3 grid gap-1.5 text-xs font-medium text-slate-600">
            Para confirmar, digite CANCELAR
            <input value={word} onChange={(e) => setWord(e.target.value)} autoComplete="off" className="h-10 rounded-md border border-slate-200 px-3 text-sm" />
          </label>
          <div className="mt-3 flex gap-2">
            <button
              type="button"
              onClick={cancel}
              disabled={pending || word.trim().toUpperCase() !== 'CANCELAR'}
              className="btn h-10 min-h-0 bg-red-600 text-[13px] text-white hover:bg-red-700 disabled:opacity-60"
            >
              {pending && <Loader2 className="h-3.5 w-3.5 animate-spin" aria-hidden />} Cancelar assinatura
            </button>
            <button type="button" onClick={() => setOpen(false)} className="btn-ghost h-10 min-h-0 text-[13px]">
              Voltar
            </button>
          </div>
        </div>
      )}
      {error && (
        <p role="alert" className="mt-3 text-sm text-red-700">
          {error}
        </p>
      )}
      {message && (
        <p role="status" className="mt-3 text-sm text-emerald-800">
          {message}
        </p>
      )}
    </div>
  );
}

function Usage({ label, used, limit }: { label: string; used: number; limit: number | null }) {
  const pct = limit === null || limit <= 0 ? 0 : Math.min(100, (used / limit) * 100);
  return (
    <div>
      <div className="flex items-end justify-between gap-3">
        <span className="text-sm text-white/65">{label}</span>
        <p className="font-display text-[1.35rem] font-extrabold leading-none tracking-tight tabular-nums">
          {used}
          <span className="mx-1.5 text-base font-medium text-white/35">/</span>
          <span className="text-base font-semibold text-white/70">{limit === null ? '∞' : limit}</span>
        </p>
      </div>
      <div className="mt-2.5 h-1.5 overflow-hidden rounded-sm bg-white/15">
        <div className="h-full rounded-sm bg-white transition-all" style={{ width: `${Math.max(pct, pct > 0 ? 4 : 0)}%` }} />
      </div>
      <p className="mt-1.5 text-[12px] text-white/45">{limit === null ? 'Sem limite neste plano' : `Limite do plano: ${limit}`}</p>
    </div>
  );
}

/* ---------- Avisos ---------- */

function Notices({ data }: { data: SettingsData }) {
  const [prefs, setPrefs] = useState<Preferences>(data.preferences);
  const save = useAction();
  const isPro = data.plan === 'PRO';
  const toggle = (key: keyof Preferences) => {
    const next = { ...prefs, [key]: !prefs[key] };
    setPrefs(next);
    save.run(() => savePreferencesAction(next));
  };
  return (
    <Section id="avisos" title="Avisos" text="Escolha o que você quer receber. Salva na hora.">
      <ul className="divide-y divide-slate-100">
        {PREFERENCE_ITEMS.map((item) => {
          const locked = item.pro && !isPro;
          const on = prefs[item.key] && !locked;
          return (
            <li key={item.key} className="flex items-center gap-4 py-3.5 first:pt-0">
              <div className="min-w-0 flex-1">
                <p className="flex flex-wrap items-center gap-2 text-sm font-medium text-slate-800">
                  {item.title}
                  <span className="rounded bg-slate-100 px-1.5 py-0.5 text-[11px] font-semibold text-slate-500">{item.channel}</span>
                  {locked && <span className="rounded bg-domu-blue-soft px-1.5 py-0.5 text-[11px] font-semibold text-domu-blue">Pro</span>}
                </p>
                <p className="mt-0.5 text-[13px] text-slate-500">{item.text}</p>
                {item.channel === 'WhatsApp' && !data.phone && on && <p className="mt-1 text-[12px] text-amber-700">Coloque seu WhatsApp no Perfil para receber.</p>}
              </div>
              <button
                type="button"
                role="switch"
                aria-checked={on}
                aria-label={item.title}
                disabled={locked}
                onClick={() => toggle(item.key)}
                className={`relative h-6 w-11 shrink-0 rounded-md transition disabled:cursor-not-allowed disabled:opacity-50 ${on ? 'bg-domu-blue' : 'bg-slate-300'}`}
              >
                <span className={`absolute top-1 h-4 w-4 rounded-[3px] bg-white shadow-sm transition-all ${on ? 'left-6' : 'left-1'}`} />
              </button>
            </li>
          );
        })}
      </ul>
      <div className="mt-2 min-h-[20px]">{save.pending ? <span className="text-[13px] text-slate-500">Salvando…</span> : save.feedback}</div>
    </Section>
  );
}

/* ---------- Conexões ---------- */

const TONE: Record<Integration['status'], string> = {
  on: 'bg-emerald-50 text-emerald-700',
  off: 'bg-slate-100 text-slate-500',
  dev: 'bg-amber-50 text-amber-800',
};

function Connections({ plan, integrations }: { plan: SettingsData['plan']; integrations: Integration[] }) {
  const isPro = plan === 'PRO';
  const rows = [
    {
      title: 'Outros programas de afiliados',
      text: 'Magalu, Shein, Hotmart e mais: liga, desliga e coloca seu ID de afiliado.',
      href: '/painel/programas',
      cta: 'Abrir programas',
    },
    { title: 'Atendente de IA no WhatsApp', text: 'Responde os clientes da loja no seu número.', href: '/painel/atendente', cta: isPro ? 'Configurar' : 'Ver no Pro' },
    { title: 'Domínio próprio', text: 'Sua loja num endereço só seu, como www.sualoja.com.br.', status: isPro ? 'Em breve' : 'Pro · em breve' },
  ];
  return (
    <Section id="conexoes" title="Conexões" text="O que liga a sua conta a outros serviços, e a situação de cada um.">
      {integrations.length > 0 && (
        <ul className="mb-2 divide-y divide-slate-100">
          {integrations.map((i) => (
            <li key={i.name} className="flex flex-col gap-3 py-3.5 first:pt-0 sm:flex-row sm:items-center sm:justify-between">
              <div className="min-w-0">
                <p className="text-sm font-medium text-slate-800">{i.name}</p>
                <p className="mt-0.5 text-[13px] text-slate-500">{i.detail}</p>
              </div>
              <div className="flex shrink-0 items-center gap-2">
                <span className={`w-fit rounded-md px-2.5 py-1 text-xs font-semibold ${TONE[i.status]}`}>{i.label}</span>
                <Link href={i.href} className="btn-ghost h-9 min-h-0 px-3 text-[13px]" aria-label={`Abrir ${i.name}`}>
                  <ArrowUpRight className="h-4 w-4" aria-hidden />
                </Link>
              </div>
            </li>
          ))}
        </ul>
      )}
      <ul className="divide-y divide-slate-100 border-t border-slate-100 pt-3.5">
        {rows.map((r) => (
          <li key={r.title} className="flex flex-col gap-3 py-3.5 first:pt-0 sm:flex-row sm:items-center sm:justify-between">
            <div className="min-w-0">
              <p className="text-sm font-medium text-slate-800">{r.title}</p>
              <p className="mt-0.5 text-[13px] text-slate-500">{r.text}</p>
            </div>
            {r.href ? (
              <Link href={r.href} className="btn-ghost h-10 min-h-0 shrink-0">
                {r.cta} <ArrowUpRight className="h-4 w-4" aria-hidden />
              </Link>
            ) : (
              <span className="w-fit shrink-0 rounded-md bg-slate-100 px-2.5 py-1 text-xs font-semibold text-slate-500">{r.status}</span>
            )}
          </li>
        ))}
      </ul>
    </Section>
  );
}

/* ---------- Seus dados ---------- */

function YourData() {
  const [downloading, setDownloading] = useState(false);
  const [err, setErr] = useState<string | null>(null);
  const [open, setOpen] = useState(false);
  const [word, setWord] = useState('');
  const [pass, setPass] = useState('');
  const del = useAction();

  const download = async () => {
    setDownloading(true);
    setErr(null);
    const r = await exportDataAction();
    setDownloading(false);
    if (!r.ok) return setErr(r.message);
    const url = URL.createObjectURL(new Blob([r.json], { type: 'application/json' }));
    const a = Object.assign(document.createElement('a'), { href: url, download: 'meus-dados-domu-sales.json' });
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <Section id="dados" title="Seus dados" text="Baixe uma cópia de tudo que está na sua conta, ou exclua a conta de vez.">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <p className="text-sm font-medium text-slate-700">Baixar meus dados</p>
          <p className="text-[13px] text-slate-500">Conta, lojas e produtos num arquivo (JSON).</p>
        </div>
        <button type="button" onClick={download} disabled={downloading} className="btn-ghost h-10 min-h-0 disabled:opacity-60">
          {downloading ? <Loader2 className="h-4 w-4 animate-spin" aria-hidden /> : <Download className="h-4 w-4" aria-hidden />} Baixar
        </button>
      </div>
      {err && <p className="mt-2 text-[13px] text-red-600">{err}</p>}

      <div className="mt-6 rounded-lg border border-red-200 p-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <p className="text-sm font-semibold text-red-700">Excluir conta</p>
            <p className="text-[13px] text-slate-600">Apaga a conta, as lojas, os produtos e as fotos. As lojas saem do ar na hora. Não dá para desfazer.</p>
          </div>
          {!open && (
            <button type="button" onClick={() => setOpen(true)} className="btn h-10 min-h-0 bg-red-50 px-4 text-red-700 hover:bg-red-100">
              Excluir conta
            </button>
          )}
        </div>
        {open && (
          <form
            className="mt-4 grid gap-4"
            noValidate
            onSubmit={(e) => {
              e.preventDefault();
              del.run(() => deleteAccountAction({ password: pass, confirm: word }));
            }}
          >
            <div className="grid gap-4 md:grid-cols-2">
              <Field id="cfg-del-word" label={`Digite ${DELETE_WORD} para confirmar`} error={del.errors.confirm}>
                <input id="cfg-del-word" value={word} onChange={(e) => setWord(e.target.value)} autoComplete="off" aria-invalid={Boolean(del.errors.confirm)} className={input} />
              </Field>
              <Field id="cfg-del-pass" label="Sua senha" error={del.errors.password}>
                <input
                  id="cfg-del-pass"
                  type="password"
                  value={pass}
                  onChange={(e) => setPass(e.target.value)}
                  autoComplete="current-password"
                  aria-invalid={Boolean(del.errors.password)}
                  className={input}
                />
              </Field>
            </div>
            <div className="flex flex-wrap items-center gap-2">
              <SaveButton pending={del.pending} tone="danger">
                Excluir minha conta
              </SaveButton>
              <button
                type="button"
                onClick={() => (setOpen(false), setWord(''), setPass(''), del.setErrors({}))}
                className="btn h-11 min-h-0 px-4 text-slate-600 hover:bg-slate-100"
              >
                Cancelar
              </button>
              {del.feedback}
            </div>
          </form>
        )}
      </div>
    </Section>
  );
}
