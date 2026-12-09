'use client';

import { useActionState, useState } from 'react';
import Link from 'next/link';
import { ArrowLeft, Check, Eye, EyeOff, Loader2, MailCheck } from 'lucide-react';
import { Logo } from '@/components/brand';
import { requestResetAction, resetPasswordAction, type ForgotState, type ResetState } from '@/lib/auth/reset-actions';
import { passwordChecks } from '@/lib/auth/rules';

const inputClass =
  'h-12 w-full rounded-lg border bg-white px-3.5 text-[15px] text-domu-ink outline-none transition placeholder:text-slate-400 focus:border-domu-blue focus:ring-4 focus:ring-domu-blue/15';

/** Moldura das telas de senha: logo, voltar e o conteúdo no centro. */
function Shell({ children }: { children: React.ReactNode }) {
  return (
    <main className="flex min-h-screen flex-col bg-domu-paper px-5 py-6 sm:px-10">
      <div className="flex items-center justify-between">
        <Logo />
        <Link href="/entrar" className="group inline-flex min-h-[44px] items-center gap-1.5 text-sm font-medium text-slate-600 hover:text-domu-navy">
          <ArrowLeft className="h-4 w-4 transition-transform group-hover:-translate-x-0.5" aria-hidden /> Voltar para entrar
        </Link>
      </div>
      <div className="mx-auto flex w-full max-w-[420px] flex-1 flex-col justify-center py-12">{children}</div>
    </main>
  );
}

function Title({ plain, accent }: { plain: string; accent: string }) {
  return (
    <h1 className="font-display text-[2.2rem] font-extrabold leading-[1.05] tracking-[-0.035em] text-domu-navy">
      {plain} <span className="font-serif text-[1.1em] font-normal italic tracking-[-0.01em] text-domu-blue">{accent}</span>
    </h1>
  );
}

export function ForgotForm({ demo }: { demo: boolean }) {
  const [state, action, pending] = useActionState<ForgotState, FormData>(requestResetAction, {});

  if (state.sent) {
    return (
      <Shell>
        <span className="flex h-12 w-12 items-center justify-center rounded-lg bg-domu-blue-soft text-domu-blue">
          <MailCheck className="h-6 w-6" aria-hidden />
        </span>
        <div className="mt-6">
          <Title plain="Confira seu" accent="e-mail." />
        </div>
        <p className="mt-3 text-[15px] leading-relaxed text-slate-600" role="status">
          Se existir uma conta com <strong className="font-semibold text-domu-navy">{state.email}</strong>, mandamos um link para criar uma senha nova. Ele vale por 1 hora.
        </p>
        <p className="mt-4 text-sm leading-relaxed text-slate-500">Não chegou em alguns minutos? Olhe a caixa de spam ou promoções, ou peça de novo.</p>
        {demo && <p className="mt-4 text-xs text-slate-500">Modo demonstração: nenhum e-mail é enviado.</p>}
        <Link href="/entrar" className="btn-primary mt-8 h-12 w-full text-[15px]">
          Voltar para entrar
        </Link>
      </Shell>
    );
  }

  return (
    <Shell>
      <Title plain="Esqueceu a" accent="senha?" />
      <p className="mt-3 text-[15px] leading-relaxed text-slate-600">Digite o e-mail da sua conta. Mandamos um link para você criar uma senha nova.</p>
      <form action={action} className="mt-8 grid gap-5" noValidate>
        <div className="grid gap-1.5">
          <label htmlFor="email" className="text-sm font-medium text-slate-700">
            E-mail
          </label>
          <input
            id="email"
            name="email"
            type="email"
            inputMode="email"
            autoComplete="email"
            defaultValue={state.email}
            aria-invalid={Boolean(state.error)}
            aria-describedby={state.error ? 'email-error' : undefined}
            className={`${inputClass} ${state.error ? 'border-red-400' : 'border-slate-300'}`}
          />
          {state.error && (
            <p id="email-error" className="text-[13px] text-red-600">
              {state.error}
            </p>
          )}
        </div>
        <button type="submit" disabled={pending} className="btn-primary h-12 w-full text-[15px] disabled:cursor-not-allowed disabled:opacity-70">
          {pending && <Loader2 className="h-4 w-4 animate-spin" aria-hidden />}
          {pending ? 'Enviando…' : 'Mandar o link'}
        </button>
      </form>
      <p className="mt-6 text-sm text-slate-600">
        Lembrou?{' '}
        <Link href="/entrar" className="font-semibold text-domu-blue hover:underline">
          Entrar
        </Link>
      </p>
    </Shell>
  );
}

export function ResetForm({ token, valid }: { token: string; valid: boolean }) {
  const [state, action, pending] = useActionState<ResetState, FormData>(resetPasswordAction, {});
  const [password, setPassword] = useState('');
  const [show, setShow] = useState(false);

  if (!valid) {
    return (
      <Shell>
        <Title plain="Esse link" accent="venceu." />
        <p className="mt-3 text-[15px] leading-relaxed text-slate-600">O link para criar senha nova vale por 1 hora e funciona uma vez só. Peça outro e use o mais recente.</p>
        <Link href="/esqueci-senha" className="btn-primary mt-8 h-12 w-full text-[15px]">
          Pedir um link novo
        </Link>
      </Shell>
    );
  }

  return (
    <Shell>
      <Title plain="Crie sua" accent="senha nova." />
      <p className="mt-3 text-[15px] leading-relaxed text-slate-600">Depois de salvar, todos os aparelhos saem da conta e você entra de novo com a senha nova.</p>
      <form action={action} className="mt-8 grid gap-5" noValidate>
        <input type="hidden" name="token" value={token} />
        <div className="grid gap-1.5">
          <label htmlFor="password" className="text-sm font-medium text-slate-700">
            Senha nova
          </label>
          <div className="relative">
            <input
              id="password"
              name="password"
              type={show ? 'text' : 'password'}
              autoComplete="new-password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              aria-describedby="password-rules"
              className={`${inputClass} ${state.fieldError ? 'border-red-400' : 'border-slate-300'} pr-12`}
            />
            <button
              type="button"
              onClick={() => setShow((v) => !v)}
              aria-label={show ? 'Esconder senha' : 'Mostrar senha'}
              aria-pressed={show}
              className="absolute right-1 top-1/2 flex h-10 w-10 -translate-y-1/2 items-center justify-center rounded-md text-slate-500 hover:bg-slate-100 hover:text-domu-navy"
            >
              {show ? <EyeOff className="h-[18px] w-[18px]" aria-hidden /> : <Eye className="h-[18px] w-[18px]" aria-hidden />}
            </button>
          </div>
          <ul id="password-rules" className="mt-1 grid gap-1 text-[13px]">
            {passwordChecks(password).map((c) => (
              <li key={c.label} className={`flex items-center gap-2 ${c.ok ? 'text-emerald-700' : 'text-slate-500'}`}>
                <span className={`flex h-4 w-4 items-center justify-center rounded ${c.ok ? 'bg-emerald-600 text-white' : 'border border-slate-300'}`}>
                  {c.ok && <Check className="h-3 w-3" aria-hidden />}
                </span>
                {c.label}
              </li>
            ))}
          </ul>
        </div>
        <div className="grid gap-1.5">
          <label htmlFor="confirm" className="text-sm font-medium text-slate-700">
            Repita a senha nova
          </label>
          <input
            id="confirm"
            name="confirm"
            type={show ? 'text' : 'password'}
            autoComplete="new-password"
            className={`${inputClass} ${state.fieldError ? 'border-red-400' : 'border-slate-300'}`}
          />
        </div>
        {(state.fieldError || state.error) && (
          <p role="alert" className="rounded-lg border border-red-200 bg-red-50 px-3.5 py-2.5 text-sm text-red-700">
            {state.fieldError ?? state.error}{' '}
            {state.error && (
              <Link href="/esqueci-senha" className="font-semibold underline">
                Pedir link novo
              </Link>
            )}
          </p>
        )}
        <button type="submit" disabled={pending} className="btn-primary h-12 w-full text-[15px] disabled:cursor-not-allowed disabled:opacity-70">
          {pending && <Loader2 className="h-4 w-4 animate-spin" aria-hidden />}
          {pending ? 'Salvando…' : 'Salvar senha nova'}
        </button>
      </form>
    </Shell>
  );
}
