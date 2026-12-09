'use client';

import { useState, useTransition } from 'react';
import { useRouter } from 'next/navigation';
import { CheckCircle2, Clock, MessageCircle, PackageCheck, QrCode, Settings2, ShoppingBag, Smile } from 'lucide-react';
import { PageHeader, PanelTitle, ProGate } from '@/components/painel/ui';
import { ChatMock } from '@/components/landing/mocks';
import { WhatsappConnect } from '@/components/painel/WhatsappConnect';
import { saveAttendantAction } from '@/lib/painel-domu/actions';
import { EXTRA_MAX, GREETING_MAX, NAME_MAX, PAYMENTS, TONES, type AttendantSettings, type AttendantState } from '@/lib/painel-domu/attendant';

const STEPS = [
  {
    icon: QrCode,
    title: 'Conecte o seu WhatsApp',
    body: 'Abre uma janela da Meta: você entra com o Facebook da empresa e lê um QR code com o WhatsApp Business. Seu número continua no celular.',
  },
  { icon: Settings2, title: 'Diga como ela deve falar', body: 'Nome da atendente, jeito de falar e o que ela precisa saber da loja.' },
  { icon: MessageCircle, title: 'Pronto: ela responde', body: 'Tira dúvidas, manda o link certo e anota os pedidos dos seus produtos.' },
];

const DOES = [
  { icon: ShoppingBag, text: 'Indica o produto certo da sua loja e manda o link' },
  { icon: PackageCheck, text: 'Anota pedidos dos seus produtos e te avisa por e-mail' },
  { icon: Clock, text: 'Responde de dia e de noite, até no fim de semana' },
  { icon: Smile, text: 'Passa a conversa para você quando precisar' },
];

const input =
  'w-full rounded-md bg-white px-3 text-[15px] text-domu-ink outline-none ring-1 ring-slate-300 transition placeholder:text-slate-400 focus:ring-2 focus:ring-domu-blue';

function HowItWorks() {
  return (
    <div className="grid content-start gap-4">
      <section className="panel p-5">
        <PanelTitle title="Como ligar" hint="Leva uns 3 minutos." />
        <ol className="mt-4 grid gap-4">
          {STEPS.map((s, i) => (
            <li key={s.title} className="flex gap-4">
              <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-md bg-domu-blue-soft text-domu-blue">
                <s.icon className="h-5 w-5" aria-hidden />
              </span>
              <div>
                <p className="text-sm font-semibold text-domu-navy">
                  {i + 1}. {s.title}
                </p>
                <p className="mt-0.5 text-sm text-slate-500">{s.body}</p>
              </div>
            </li>
          ))}
        </ol>
      </section>
      <section className="panel p-5">
        <PanelTitle title="O que ela faz" />
        <ul className="mt-4 grid gap-3 sm:grid-cols-2">
          {DOES.map((d) => (
            <li key={d.text} className="flex items-start gap-3 rounded-md bg-slate-50 p-3 text-sm text-slate-700">
              <d.icon className="mt-0.5 h-4 w-4 shrink-0 text-domu-blue" aria-hidden />
              {d.text}
            </li>
          ))}
        </ul>
      </section>
    </div>
  );
}

function Example() {
  return (
    <section className="relative overflow-hidden rounded-lg bg-domu-navy p-6 sm:p-10">
      <p className="mb-6 text-xs font-semibold uppercase tracking-[.14em] text-sky-300">Exemplo de conversa</p>
      <ChatMock />
    </section>
  );
}

function Switch({ on, onChange, label }: { on: boolean; onChange: (v: boolean) => void; label: string }) {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={on}
      aria-label={label}
      onClick={() => onChange(!on)}
      className={`relative h-6 w-11 shrink-0 rounded-md transition ${on ? 'bg-domu-blue' : 'bg-slate-300'}`}
    >
      <span className={`absolute top-1 h-4 w-4 rounded-[3px] bg-white shadow-sm transition-all ${on ? 'left-6' : 'left-1'}`} />
    </button>
  );
}

function Settings({ state, hasOwn }: { state: AttendantState; hasOwn: boolean }) {
  const [s, setS] = useState<AttendantSettings>(state.settings);
  const [msg, setMsg] = useState<{ ok: boolean; text: string } | null>(null);
  const [pending, start] = useTransition();
  const set = <K extends keyof AttendantSettings>(k: K, v: AttendantSettings[K]) => setS((prev) => ({ ...prev, [k]: v }));

  function save(next = s) {
    setMsg(null);
    start(async () => {
      const res = await saveAttendantAction(next);
      setMsg({ ok: res.ok, text: res.message });
    });
  }

  const tone = TONES.find((t) => t.id === s.tone) ?? TONES[0];

  return (
    <div className="grid content-start gap-4">
      <section className="panel p-5">
        <div className="flex items-start gap-4">
          <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-md bg-emerald-50 text-emerald-600">
            <CheckCircle2 className="h-5 w-5" aria-hidden />
          </span>
          <div className="min-w-0 flex-1">
            <p className="text-sm font-semibold text-domu-navy">WhatsApp conectado{state.phone ? `: ${state.phone}` : ''}</p>
            <p className="mt-0.5 text-sm text-slate-500">
              {state.replies7d > 0 ? `${state.replies7d} respostas da atendente nos últimos 7 dias.` : 'Seu número continua funcionando no celular.'}
            </p>
          </div>
        </div>
        <div className="mt-5 flex items-center gap-4 rounded-md bg-slate-50 p-4">
          <div className="min-w-0 flex-1">
            <p className="text-sm font-semibold text-domu-navy">{s.enabled ? 'Atendente ligada' : 'Atendente desligada'}</p>
            <p className="mt-0.5 text-[13px] text-slate-500">
              {s.enabled
                ? 'Ela responde quem chamar no seu WhatsApp. Quando você responde pelo celular, ela fica 12 horas sem falar com aquela pessoa.'
                : 'Ligue quando terminar de ajustar abaixo.'}
            </p>
          </div>
          <Switch
            on={s.enabled}
            label="Ligar a atendente"
            onChange={(v) => {
              const next = { ...s, enabled: v };
              setS(next);
              save(next);
            }}
          />
        </div>
      </section>

      <section className="panel p-5">
        <PanelTitle title="Como ela fala" hint="Ela já sabe os produtos, preços e links da sua loja." />
        <form
          className="mt-4 grid gap-4"
          onSubmit={(e) => {
            e.preventDefault();
            save();
          }}
        >
          <div className="grid gap-1.5">
            <label htmlFor="at-name" className="text-sm font-medium text-slate-700">
              Nome da atendente
            </label>
            <input
              id="at-name"
              className={`${input} h-11`}
              maxLength={NAME_MAX}
              placeholder="Ex.: Bia"
              value={s.assistant_name}
              onChange={(e) => set('assistant_name', e.target.value)}
            />
          </div>

          <fieldset className="grid gap-1.5">
            <legend className="mb-1.5 text-sm font-medium text-slate-700">Jeito de falar</legend>
            <div className="grid gap-2 sm:grid-cols-3">
              {TONES.map((t) => (
                <label
                  key={t.id}
                  className={`cursor-pointer rounded-md px-3 py-2.5 text-sm ring-1 transition ${s.tone === t.id ? 'bg-domu-blue-soft font-semibold text-domu-blue ring-domu-blue' : 'text-slate-700 ring-slate-200 hover:ring-slate-300'}`}
                >
                  <input type="radio" name="tone" value={t.id} checked={s.tone === t.id} onChange={() => set('tone', t.id)} className="sr-only" />
                  {t.label}
                </label>
              ))}
            </div>
            <p className="text-[13px] text-slate-500">Exemplo: “{tone.sample}”</p>
          </fieldset>

          <div className="flex items-center gap-4">
            <p className="flex-1 text-sm text-slate-700">Pode usar emoji</p>
            <Switch on={s.use_emojis} label="Pode usar emoji" onChange={(v) => set('use_emojis', v)} />
          </div>

          <div className="grid gap-1.5">
            <label htmlFor="at-greet" className="text-sm font-medium text-slate-700">
              Mensagem de boas-vindas <span className="font-normal text-slate-400">(opcional)</span>
            </label>
            <input
              id="at-greet"
              className={`${input} h-11`}
              maxLength={GREETING_MAX}
              placeholder="Ex.: Oi! Aqui é da Achadinhos da Ana. Procura algum produto?"
              value={s.greeting}
              onChange={(e) => set('greeting', e.target.value)}
            />
          </div>

          {hasOwn && (
            <fieldset className="grid gap-1.5">
              <legend className="mb-1.5 text-sm font-medium text-slate-700">Pagamento dos seus produtos</legend>
              <div className="flex flex-wrap gap-2">
                {PAYMENTS.map((p) => {
                  const on = s.payment_methods.includes(p);
                  return (
                    <label
                      key={p}
                      className={`cursor-pointer rounded-md px-3 py-2 text-sm ring-1 transition ${on ? 'bg-domu-blue-soft font-semibold text-domu-blue ring-domu-blue' : 'text-slate-700 ring-slate-200 hover:ring-slate-300'}`}
                    >
                      <input
                        type="checkbox"
                        className="sr-only"
                        checked={on}
                        onChange={() => set('payment_methods', on ? s.payment_methods.filter((x) => x !== p) : [...s.payment_methods, p])}
                      />
                      {p}
                    </label>
                  );
                })}
              </div>
            </fieldset>
          )}

          <div className="grid gap-1.5">
            <label htmlFor="at-extra" className="text-sm font-medium text-slate-700">
              O que ela precisa saber <span className="font-normal text-slate-400">(opcional)</span>
            </label>
            <textarea
              id="at-extra"
              rows={4}
              className={`${input} py-2.5`}
              maxLength={EXTRA_MAX}
              placeholder={
                hasOwn
                  ? 'Ex.: Entrego no centro de Campinas às terças e sextas. Retirada no metrô Paulista.'
                  : 'Ex.: Escolho os produtos com mais avaliações. Novidades toda segunda.'
              }
              value={s.extra_info}
              onChange={(e) => set('extra_info', e.target.value)}
            />
            <p className="text-[13px] text-slate-500">Ela nunca inventa preço, prazo ou desconto: o que não estiver aqui, ela passa para você.</p>
          </div>

          <div className="flex flex-wrap items-center gap-3">
            <button type="submit" disabled={pending} className="btn-primary disabled:opacity-60">
              {pending ? 'Salvando…' : 'Salvar'}
            </button>
            {msg && (
              <p role="status" className={`text-[13px] ${msg.ok ? 'text-emerald-700' : 'text-red-600'}`}>
                {msg.text}
              </p>
            )}
          </div>
        </form>
      </section>
    </div>
  );
}

export function AttendantView({ state, hasOwn, meta }: { state: AttendantState; hasOwn: boolean; meta: { appId: string; configId: string } | null }) {
  const router = useRouter();
  const [connected, setConnected] = useState(state.connected);

  return (
    <>
      <PageHeader title="Atendente IA" subtitle="Responde quem chama no seu WhatsApp com os produtos da sua loja." />
      {!state.allowed && (
        <ProGate title="A atendente de IA é do plano Pro" body="Você conecta o seu WhatsApp e ela atende os clientes usando os produtos da sua loja. Veja abaixo como funciona." />
      )}

      {state.allowed && !connected && (
        <section className="panel mb-4 flex flex-col gap-4 p-5 sm:flex-row sm:items-center">
          <div className="min-w-0 flex-1">
            <p className="font-display font-bold text-domu-navy">Conecte o WhatsApp Business da loja</p>
            <p className="mt-1 text-sm text-slate-500">
              {state.configured
                ? 'Conexão oficial da Meta. Tenha o celular com o WhatsApp Business por perto para ler o QR code.'
                : 'A conexão com o WhatsApp está quase pronta. Assim que liberarmos, o botão aparece aqui.'}
            </p>
            {state.error && <p className="mt-1 text-[13px] text-amber-700">{state.error}</p>}
          </div>
          {state.configured && meta && (
            <WhatsappConnect
              appId={meta.appId}
              configId={meta.configId}
              onDone={() => {
                setConnected(true);
                router.refresh();
              }}
            />
          )}
        </section>
      )}

      <div className={`grid grid-cols-1 gap-4 xl:grid-cols-[minmax(0,1fr)_minmax(0,1.1fr)] ${state.allowed ? '' : 'mt-4'}`}>
        {state.allowed && connected ? <Settings state={state} hasOwn={hasOwn} /> : <HowItWorks />}
        <Example />
      </div>
    </>
  );
}
