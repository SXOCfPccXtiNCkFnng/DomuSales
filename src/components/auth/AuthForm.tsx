'use client';

import { useActionState, useState } from 'react';
import Link from 'next/link';
import { ArrowLeft, Check, Eye, EyeOff, Loader2 } from 'lucide-react';
import { Logo } from '@/components/brand';
import { loginAction, signupAction } from '@/lib/auth/actions';
import { passwordChecks, type AuthState, type Plan } from '@/lib/auth/rules';

const PERKS = {
  signup: ['Shopee, Mercado Livre e Amazon sem precisar ter produto', 'Seus próprios produtos na mesma loja', 'Atendente de IA no WhatsApp', 'Sem fidelidade: cancele quando quiser'],
  login: ['Cliques e vendas de todos os canais', 'Dicas da IA toda semana', 'Sua loja sempre no ar'],
};

const inputClass =
  'h-12 w-full rounded-lg border bg-white px-3.5 text-[15px] text-domu-ink outline-none transition placeholder:text-slate-400 focus:border-domu-blue focus:ring-4 focus:ring-domu-blue/15';

function FieldError({ id, msg }: { id: string; msg?: string }) {
  if (!msg) return null;
  return (
    <p id={id} className="text-[13px] text-red-600">
      {msg}
    </p>
  );
}

/**
 * Telas de entrar e criar conta. As regras ficam em lib/auth (valem no servidor);
 * aqui só mostramos os erros de cada campo e a lista da senha enquanto a pessoa digita.
 * Depois do cadastro a pessoa volta para o login (não entra direto no painel).
 */
export default function AuthForm({
  mode,
  plan,
  next,
  demo,
  justRegistered,
  justReset,
  emailPrefill,
}: {
  mode: 'login' | 'signup';
  plan?: Plan;
  next?: string;
  demo: boolean;
  justRegistered?: boolean;
  justReset?: boolean;
  emailPrefill?: string;
}) {
  const signup = mode === 'signup';
  const [state, action, pending] = useActionState<AuthState, FormData>(signup ? signupAction : loginAction, {});
  const [showPassword, setShowPassword] = useState(false);
  const [password, setPassword] = useState('');
  const e = state.errors ?? {};
  const border = (bad?: string) => (bad ? 'border-red-400' : 'border-slate-300');
  const emailDefault = state.values?.email ?? emailPrefill ?? '';

  return (
    <div className="grid min-h-screen lg:grid-cols-[1fr_1.05fr]">
      {/* Formulário */}
      <main className="flex flex-col bg-domu-paper px-5 py-6 sm:px-10">
        <div className="flex items-center justify-between">
          <Logo />
          <Link href="/" className="group inline-flex min-h-[44px] items-center gap-1.5 text-sm font-medium text-slate-600 hover:text-domu-navy">
            <ArrowLeft className="h-4 w-4 transition-transform group-hover:-translate-x-0.5" aria-hidden /> Voltar para o site
          </Link>
        </div>

        <div className="mx-auto flex w-full max-w-[420px] flex-1 flex-col justify-center py-12">
          <h1 className="font-display text-[2.4rem] font-extrabold leading-[1.05] tracking-[-0.035em] text-domu-navy">
            {signup ? 'Crie sua' : 'Que bom te ver'}{' '}
            <span className="whitespace-nowrap font-serif text-[1.1em] font-normal italic tracking-[-0.01em] text-domu-blue">{signup ? 'loja online.' : 'de novo.'}</span>
          </h1>
          <p className="mt-3 text-[15px] leading-relaxed text-slate-600">
            {signup
              ? 'Leva um minuto. Depois você entra, escolhe o plano e monta a loja.'
              : 'Entre para ver sua loja, seus cliques e suas vendas.'}
          </p>

          {!signup && justRegistered && (
            <p role="status" className="mt-6 rounded-lg border border-emerald-200 bg-emerald-50 px-3.5 py-2.5 text-sm text-emerald-800">
              Conta criada com sucesso. Entre com o e-mail e a senha que você acabou de cadastrar.
            </p>
          )}

          {!signup && justReset && (
            <p role="status" className="mt-6 rounded-lg border border-emerald-200 bg-emerald-50 px-3.5 py-2.5 text-sm text-emerald-800">
              Senha nova salva. Entre com ela.
            </p>
          )}

          <form action={action} className="mt-8 grid gap-5" noValidate>
            {signup && <input type="hidden" name="plan" value={plan ?? 'ESSENCIAL'} />}
            {!signup && <input type="hidden" name="next" value={next ?? '/painel'} />}

            {signup && (
              <div className="grid gap-1.5">
                <label htmlFor="name" className="text-sm font-medium text-slate-700">
                  Seu nome
                </label>
                <input
                  id="name"
                  name="name"
                  autoComplete="name"
                  defaultValue={state.values?.name}
                  aria-invalid={Boolean(e.name)}
                  aria-describedby={e.name ? 'name-error' : undefined}
                  className={`${inputClass} ${border(e.name)}`}
                />
                <FieldError id="name-error" msg={e.name} />
              </div>
            )}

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
                defaultValue={emailDefault}
                aria-invalid={Boolean(e.email)}
                aria-describedby={e.email ? 'email-error' : undefined}
                className={`${inputClass} ${border(e.email)}`}
              />
              <FieldError id="email-error" msg={e.email} />
            </div>

            <div className="grid gap-1.5">
              <div className="flex items-baseline justify-between gap-3">
                <label htmlFor="password" className="text-sm font-medium text-slate-700">
                  Senha
                </label>
                {!signup && (
                  <Link href="/esqueci-senha" className="text-[13px] font-semibold text-domu-blue hover:underline">
                    Esqueci minha senha
                  </Link>
                )}
              </div>
              <div className="relative">
                <input
                  id="password"
                  name="password"
                  type={showPassword ? 'text' : 'password'}
                  autoComplete={signup ? 'new-password' : 'current-password'}
                  value={password}
                  onChange={(ev) => setPassword(ev.target.value)}
                  aria-invalid={Boolean(e.password)}
                  aria-describedby={[signup ? 'password-rules' : '', e.password ? 'password-error' : ''].filter(Boolean).join(' ') || undefined}
                  className={`${inputClass} ${border(e.password)} pr-12`}
                />
                <button
                  type="button"
                  onClick={() => setShowPassword((v) => !v)}
                  aria-label={showPassword ? 'Esconder senha' : 'Mostrar senha'}
                  aria-pressed={showPassword}
                  className="absolute right-1 top-1/2 flex h-10 w-10 -translate-y-1/2 items-center justify-center rounded-md text-slate-500 hover:bg-slate-100 hover:text-domu-navy"
                >
                  {showPassword ? <EyeOff className="h-[18px] w-[18px]" aria-hidden /> : <Eye className="h-[18px] w-[18px]" aria-hidden />}
                </button>
              </div>
              <FieldError id="password-error" msg={e.password} />
              {signup && (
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
              )}
            </div>

            {signup && (
              <div className="grid gap-1.5">
                <label className="flex cursor-pointer items-start gap-3 text-sm leading-snug text-slate-600">
                  <input
                    type="checkbox"
                    name="terms"
                    aria-invalid={Boolean(e.terms)}
                    aria-describedby={e.terms ? 'terms-error' : undefined}
                    className="mt-0.5 h-[18px] w-[18px] shrink-0 rounded border-slate-300 accent-domu-blue"
                  />
                  <span>
                    Aceito os{' '}
                    <Link href="/termos" target="_blank" className="font-medium text-domu-blue underline-offset-2 hover:underline">
                      termos de uso
                    </Link>{' '}
                    e a{' '}
                    <Link href="/privacidade" target="_blank" className="font-medium text-domu-blue underline-offset-2 hover:underline">
                      política de privacidade
                    </Link>{' '}
                    da Domu Sales.
                  </span>
                </label>
                <FieldError id="terms-error" msg={e.terms} />
              </div>
            )}

            {e.form && (
              <p role="alert" className="rounded-lg border border-red-200 bg-red-50 px-3.5 py-2.5 text-sm text-red-700">
                {e.form}
              </p>
            )}

            <button type="submit" disabled={pending} className="btn-primary h-12 w-full text-[15px] disabled:cursor-not-allowed disabled:opacity-70">
              {pending && <Loader2 className="h-4 w-4 animate-spin" aria-hidden />}
              {signup ? (pending ? 'Criando sua conta…' : 'Criar minha conta') : pending ? 'Entrando…' : 'Entrar'}
            </button>
          </form>

          <p className="mt-6 text-sm text-slate-600">
            {signup ? 'Já tem conta? ' : 'Ainda não tem conta? '}
            <Link href={signup ? '/entrar' : '/cadastro'} className="font-semibold text-domu-blue hover:underline">
              {signup ? 'Entrar' : 'Criar minha loja'}
            </Link>
          </p>

          {demo && (
            <p className="mt-8 border-t border-slate-200 pt-4 text-xs leading-relaxed text-slate-500">
              Modo demonstração: o banco ainda não está ligado. O fluxo de cadastro, login e plano funciona na interface, com dados de exemplo no painel.
            </p>
          )}
        </div>
      </main>

      {/* Painel da marca: azul, com uma grade leve e dois arcos de luz ao fundo */}
      <aside className="relative hidden overflow-hidden bg-domu-blue text-white lg:sticky lg:top-0 lg:flex lg:h-screen lg:items-center lg:justify-center lg:p-12">
        <div aria-hidden className="absolute inset-0 bg-[radial-gradient(120%_80%_at_50%_0%,#2F7BFF_0%,#0560F0_45%,#0340B0_100%)]" />
        <div
          aria-hidden
          className="absolute inset-0 opacity-[.18] [background-image:linear-gradient(rgb(255_255_255/.5)_1px,transparent_1px),linear-gradient(90deg,rgb(255_255_255/.5)_1px,transparent_1px)] [background-size:56px_56px] [mask-image:radial-gradient(70%_60%_at_50%_50%,#000,transparent)]"
        />
        <div aria-hidden className="absolute left-1/2 top-1/2 h-[760px] w-[760px] -translate-x-1/2 -translate-y-1/2 rounded-full border border-white/15" />
        <div aria-hidden className="absolute left-1/2 top-1/2 h-[1080px] w-[1080px] -translate-x-1/2 -translate-y-1/2 rounded-full border border-white/10" />
        <div className="relative z-10 mx-auto max-w-xl text-center">
          <p className="font-display text-[3.4rem] font-extrabold leading-[1.02] tracking-[-0.04em] xl:text-[4rem]">
            {signup ? 'Sua loja no ar' : 'Tudo o que você vende,'}{' '}
            <span className="whitespace-nowrap font-serif text-[1.1em] font-normal italic tracking-[-0.01em] text-[#CFE0FF]">{signup ? 'ainda hoje.' : 'num painel só.'}</span>
          </p>
          <ul className="mx-auto mt-10 grid w-fit gap-4 text-left">
            {PERKS[mode].map((p) => (
              <li key={p} className="flex items-start gap-3 text-[17px] leading-snug text-white/90">
                <span className="mt-0.5 flex h-6 w-6 shrink-0 items-center justify-center rounded-md bg-white text-domu-blue">
                  <Check className="h-4 w-4" strokeWidth={3} aria-hidden />
                </span>
                {p}
              </li>
            ))}
          </ul>
        </div>
      </aside>
    </div>
  );
}
