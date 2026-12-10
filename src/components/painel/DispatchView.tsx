'use client';

import { useMemo, useState, useTransition } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { GroupKit } from '@/components/painel/GroupKit';
import { PageHeader, PanelTitle, ProGate } from '@/components/painel/ui';
import { sendCampaignAction } from '@/lib/painel-domu/actions';
import { CAMPAIGN_STATUS, fillPreview, TEMPLATE_STATUS, VARIABLE_LABEL, type CampaignsState } from '@/lib/painel-domu/campaigns';

const input =
  'h-11 w-full rounded-md bg-white px-3 text-[15px] text-domu-ink outline-none ring-1 ring-slate-300 transition placeholder:text-slate-400 focus:ring-2 focus:ring-domu-blue disabled:bg-slate-50';

const brl = (n: number) => n.toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' });
const n = (v: number) => v.toLocaleString('pt-BR');

function StatusTag({ status }: { status: string }) {
  const s = TEMPLATE_STATUS[status] ?? TEMPLATE_STATUS.PENDING;
  const cls = s.tone === 'ok' ? 'bg-emerald-50 text-emerald-700' : s.tone === 'bad' ? 'bg-red-50 text-red-700' : 'bg-amber-50 text-amber-700';
  return <span className={`rounded px-1.5 py-0.5 text-[11px] font-semibold ${cls}`}>{s.label}</span>;
}

/** Valor padrão do campo vindo do produto escolhido. */
function fromProduct(variable: string, p: { title: string; price: number; link: string }) {
  if (variable === 'link') return p.link;
  return p.price > 0 ? `${p.title} por ${brl(p.price)}` : p.title;
}

function Composer({ state, storeName }: { state: CampaignsState; storeName: string }) {
  const router = useRouter();
  const approved = state.templates.filter((t) => t.status === 'APPROVED');
  const [name, setName] = useState(approved[0]?.name ?? state.templates[0]?.name ?? '');
  const tpl = state.templates.find((t) => t.name === name);
  const [productId, setProductId] = useState('');
  const [values, setValues] = useState<Record<string, string>>({ link: state.storeUrl ?? '' });
  const [image, setImage] = useState('');
  const [when, setWhen] = useState<'agora' | 'agendar'>('agora');
  const [at, setAt] = useState('');
  const [confirm, setConfirm] = useState(false);
  const [msg, setMsg] = useState<{ ok: boolean; text: string } | null>(null);
  const [pending, start] = useTransition();

  const left = Math.max(0, state.monthlyLimit - state.usedThisMonth);
  const preview = useMemo(() => (tpl ? fillPreview(tpl.body, values, storeName) : ''), [tpl, values, storeName]);

  function pickProduct(id: string) {
    setProductId(id);
    const p = state.products.find((x) => x.id === id);
    if (!p || !tpl) return;
    setValues((v) => ({ ...v, ...Object.fromEntries(tpl.variables.map((k) => [k, fromProduct(k, p)])) }));
    if (p.image) setImage(p.image);
  }

  function send() {
    if (!tpl) return;
    if (!confirm) return setConfirm(true);
    setConfirm(false);
    setMsg(null);
    start(async () => {
      const res = await sendCampaignAction({
        templateName: tpl.name,
        values: Object.fromEntries(tpl.variables.map((k) => [k, values[k] ?? ''])),
        headerImageUrl: tpl.image ? image : undefined,
        scheduledAt: when === 'agendar' && at ? new Date(at).toISOString() : undefined,
      });
      setMsg({ ok: res.ok, text: res.message });
      if (res.ok) router.refresh();
    });
  }

  const canSend = Boolean(tpl && tpl.status === 'APPROVED' && state.contacts > 0 && (when === 'agora' || at));

  return (
    <div className="grid grid-cols-1 gap-4 xl:grid-cols-[minmax(0,1.2fr)_minmax(0,1fr)]">
      <section className="panel p-5">
        <PanelTitle title="Nova mensagem" hint="Vai para quem já conversou com a sua loja no WhatsApp." />
        <fieldset className="mt-4 grid gap-2">
          <legend className="mb-2 text-sm font-medium text-slate-700">Que mensagem?</legend>
          {state.templates.map((t) => (
            <label
              key={t.name}
              className={`flex cursor-pointer items-center gap-3 rounded-md px-3 py-2.5 text-sm ring-1 transition ${name === t.name ? 'bg-domu-blue-soft ring-domu-blue' : 'ring-slate-200 hover:ring-slate-300'}`}
            >
              <input type="radio" name="tpl" className="sr-only" checked={name === t.name} onChange={() => (setName(t.name), setConfirm(false))} />
              <span className={`flex-1 ${name === t.name ? 'font-semibold text-domu-blue' : 'text-slate-700'}`}>
                {t.description}
                {t.image ? ' (com foto)' : ''}
              </span>
              <StatusTag status={t.status} />
            </label>
          ))}
          {!state.templates.length && <p className="text-sm text-slate-500">As mensagens estão sendo preparadas. Volte em alguns minutos.</p>}
        </fieldset>

        {tpl && (
          <div className="mt-5 grid gap-4">
            {state.products.length > 0 && (
              <div className="grid gap-1.5">
                <label htmlFor="d-prod" className="text-sm font-medium text-slate-700">
                  Preencher com um produto <span className="font-normal text-slate-400">(opcional)</span>
                </label>
                <select id="d-prod" className={input} value={productId} onChange={(e) => pickProduct(e.target.value)}>
                  <option value="">Escolha um produto da loja</option>
                  {state.products.map((p) => (
                    <option key={p.id} value={p.id}>
                      {p.title}
                      {p.price > 0 ? ` · ${brl(p.price)}` : ''}
                    </option>
                  ))}
                </select>
              </div>
            )}

            {tpl.variables.map((v) => (
              <div key={v} className="grid gap-1.5">
                <label htmlFor={`d-${v}`} className="text-sm font-medium text-slate-700">
                  {VARIABLE_LABEL[v] ?? v}
                </label>
                <input
                  id={`d-${v}`}
                  className={input}
                  maxLength={300}
                  placeholder={v === 'link' ? 'https://' : v === 'oferta' ? 'Ex.: fone sem fio por R$ 89,90' : 'Ex.: garrafas térmicas de 1 litro'}
                  value={values[v] ?? ''}
                  onChange={(e) => (setValues((x) => ({ ...x, [v]: e.target.value })), setConfirm(false))}
                />
              </div>
            ))}

            {tpl.image && (
              <div className="grid gap-1.5">
                <label htmlFor="d-img" className="text-sm font-medium text-slate-700">
                  Link da foto (JPG ou PNG)
                </label>
                <input id="d-img" className={input} placeholder="https://" value={image} onChange={(e) => setImage(e.target.value.trim())} />
                <p className="text-[13px] text-slate-500">Escolher um produto acima já preenche com a foto dele.</p>
              </div>
            )}

            <fieldset className="grid gap-2">
              <legend className="mb-1.5 text-sm font-medium text-slate-700">Quando</legend>
              <div className="flex flex-wrap gap-2">
                {(['agora', 'agendar'] as const).map((w) => (
                  <label
                    key={w}
                    className={`cursor-pointer rounded-md px-3 py-2 text-sm ring-1 transition ${when === w ? 'bg-domu-blue-soft font-semibold text-domu-blue ring-domu-blue' : 'text-slate-700 ring-slate-200'}`}
                  >
                    <input type="radio" name="when" className="sr-only" checked={when === w} onChange={() => setWhen(w)} />
                    {w === 'agora' ? 'Agora' : 'Agendar'}
                  </label>
                ))}
              </div>
              {when === 'agendar' && (
                <input type="datetime-local" aria-label="Data e hora do envio" className={`${input} sm:max-w-xs`} value={at} onChange={(e) => setAt(e.target.value)} />
              )}
            </fieldset>

            <div className="flex flex-wrap items-center gap-3 border-t border-slate-100 pt-4">
              <button type="button" onClick={send} disabled={!canSend || pending} className={`${confirm ? 'btn-dark' : 'btn-primary'} disabled:opacity-60`}>
                {pending
                  ? 'Enviando…'
                  : confirm
                    ? `Confirmar: enviar para ${n(state.contacts)} contatos`
                    : when === 'agendar'
                      ? 'Agendar envio'
                      : `Enviar para ${n(state.contacts)} contatos`}
              </button>
              {confirm && (
                <button type="button" className="btn-ghost" onClick={() => setConfirm(false)}>
                  Voltar
                </button>
              )}
              {tpl.status !== 'APPROVED' && <p className="text-[13px] text-amber-700">Essa mensagem ainda não foi aprovada pela Meta.</p>}
              {msg && (
                <p role="status" className={`text-[13px] ${msg.ok ? 'text-emerald-700' : 'text-red-600'}`}>
                  {msg.text}
                </p>
              )}
            </div>
            <p className="text-[13px] text-slate-500">
              Restam {n(left)} de {n(state.monthlyLimit)} mensagens neste mês. A Meta cobra cada mensagem de oferta no cartão da sua conta do WhatsApp Business. Quem responder SAIR
              não recebe mais.
            </p>
          </div>
        )}
      </section>

      <section className="rounded-lg bg-[#E9E4DC] p-5 sm:p-8">
        <p className="mb-4 text-xs font-semibold uppercase tracking-[.14em] text-slate-500">Como chega no WhatsApp</p>
        <div className="max-w-sm rounded-lg rounded-tl-none bg-white p-2 shadow-sm">
          {tpl?.image && (
            <div className="mb-2 aspect-[1.91/1] overflow-hidden rounded-md bg-slate-100">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              {image ? (
                <img src={image} alt="" className="h-full w-full object-cover" />
              ) : (
                <div className="flex h-full items-center justify-center text-xs text-slate-400">Foto</div>
              )}
            </div>
          )}
          <p className="whitespace-pre-line break-words px-1.5 pb-1 text-[14px] leading-relaxed text-slate-800">{preview || 'Escolha uma mensagem.'}</p>
        </div>
      </section>
    </div>
  );
}

function History({ state }: { state: CampaignsState }) {
  if (!state.campaigns.length) return null;
  const fmt = new Intl.DateTimeFormat('pt-BR', { day: '2-digit', month: '2-digit', hour: '2-digit', minute: '2-digit', timeZone: 'America/Sao_Paulo' });
  return (
    <section className="panel mt-4 p-5">
      <PanelTitle title="Últimos disparos" />
      <div className="mt-3 overflow-x-auto">
        <table className="w-full min-w-[560px] text-sm">
          <thead>
            <tr className="text-left text-[12px] text-slate-500">
              <th className="py-2 font-medium">Mensagem</th>
              <th className="py-2 font-medium">Situação</th>
              <th className="py-2 text-right font-medium">Enviadas</th>
              <th className="py-2 text-right font-medium">Entregues</th>
              <th className="py-2 text-right font-medium">Lidas</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {state.campaigns.map((c) => (
              <tr key={c.id}>
                <td className="py-2.5 pr-3 text-slate-800">
                  {c.name}
                  <span className="block text-[12px] text-slate-400">{fmt.format(new Date(c.scheduled_at ?? c.created_at))}</span>
                </td>
                <td className="py-2.5 text-slate-600">{CAMPAIGN_STATUS[c.status] ?? c.status}</td>
                <td className="py-2.5 text-right tabular-nums text-slate-800">
                  {n(c.sent_count)}/{n(c.total_leads)}
                </td>
                <td className="py-2.5 text-right tabular-nums text-slate-800">{n(c.delivered_count)}</td>
                <td className="py-2.5 text-right tabular-nums text-slate-800">{n(c.read_count)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </section>
  );
}

export function DispatchView({ state, isPro, storeName }: { state: CampaignsState; isPro: boolean; storeName: string }) {
  return (
    <>
      <PageHeader title="Disparos" subtitle="Mande novidades e ofertas para quem já conversou com a sua loja no WhatsApp." />
      {!isPro ? (
        <ProGate title="Os disparos são do plano Pro" body="Avise quem já conversou com você quando chegar produto novo ou oferta, com o link certo da sua loja." />
      ) : !state.allowed ? (
        <section className="panel p-5 text-sm text-slate-600">Sua assinatura precisa estar em dia para disparar. Veja em Configurações → Plano.</section>
      ) : !state.configured || !state.connected ? (
        <section className="panel flex flex-col gap-4 p-5 sm:flex-row sm:items-center">
          <div className="min-w-0 flex-1">
            <p className="font-display font-bold text-domu-navy">Conecte o seu WhatsApp primeiro</p>
            <p className="mt-1 text-sm text-slate-500">Os disparos saem pelo número da loja. A conexão fica na tela da Atendente IA.</p>
            {state.error && <p className="mt-1 text-[13px] text-amber-700">{state.error}</p>}
          </div>
          <Link href="/painel/atendente" className="btn-primary shrink-0">
            Conectar WhatsApp
          </Link>
        </section>
      ) : (
        <>
          <div className="mb-4 grid grid-cols-2 gap-4 lg:grid-cols-3">
            <div className="panel p-5">
              <p className="text-[13px] text-slate-500">Contatos que podem receber</p>
              <p className="mt-1 font-display text-2xl font-bold tabular-nums text-domu-navy">{n(state.contacts)}</p>
            </div>
            <div className="panel p-5">
              <p className="text-[13px] text-slate-500">Mensagens neste mês</p>
              <p className="mt-1 font-display text-2xl font-bold tabular-nums text-domu-navy">
                {n(state.usedThisMonth)}
                <span className="text-base font-semibold text-slate-400"> / {n(state.monthlyLimit)}</span>
              </p>
            </div>
          </div>
          {state.contacts === 0 && (
            <p className="mb-4 rounded-md bg-amber-50 p-3 text-[13px] text-amber-800">
              Ainda não há contatos. Eles aparecem aqui quando alguém manda mensagem para o WhatsApp da loja.
            </p>
          )}
          <Composer state={state} storeName={storeName} />
          <History state={state} />
        </>
      )}
      <GroupKit products={state.products} storeName={storeName} storeUrl={state.storeUrl} />
    </>
  );
}
