'use client';

import { useMemo, useRef, useState, useTransition } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { BookOpen, Check, ExternalLink, Link2, Loader2, RefreshCw } from 'lucide-react';
import { guideFor } from '@/lib/guides';
import { BusyStatus } from '@/components/painel/BusyStatus';
import { ChannelIcon } from '@/components/brand';
import { PageHeader } from '@/components/painel/ui';
import { DIRECT_PROGRAMS, type Channel, type ChannelDef } from '@/lib/channels';
import { formatMetric, hydrate, metricOf, periodDays, sumDays, type Day, type SerialDay } from '@/lib/metrics';
import { saveMlLinkAction, saveProgramAction, saveShopeeLinkAction } from '@/lib/painel/actions';
import { parseMlTag } from '@/lib/links/ml-tag';
import { parseShopeeId } from '@/lib/links/shopee-tag';
import type { ProgramConnection } from '@/lib/painel/queries';
import { connectShopeeAction, disconnectShopeeAction, syncShopeeNowAction } from '@/lib/shopee/actions';

const DEFAULT_STEPS = [
  'Cadastre-se no programa de afiliados pelo botão abaixo',
  'Volte aqui e ligue o programa (e conecte a conta, quando pedir)',
  'Os produtos em alta entram sozinhos; você escolhe quais vão para a loja',
];

const inputClass = 'h-10 w-full rounded-md bg-white px-3 text-sm text-domu-ink outline-none ring-1 ring-slate-200 focus:ring-2 focus:ring-domu-blue';

export default function ProgramsView({
  history: serial,
  active: initialActive,
  tags: initialTags,
  connections: initialConnections,
  demo,
}: {
  history: SerialDay[];
  active: string[];
  tags: Record<string, string>;
  connections: Record<string, ProgramConnection>;
  demo: boolean;
}) {
  const history = useMemo(() => hydrate(serial), [serial]);
  const [active, setActive] = useState<Set<string>>(new Set(initialActive));
  const [tags, setTags] = useState<Record<string, string>>(initialTags);
  const [connections, setConnections] = useState(initialConnections);
  const [error, setError] = useState<string | null>(null);
  const timers = useRef<Record<string, ReturnType<typeof setTimeout>>>({});
  const current = periodDays(30, history).current;
  const earnings = DIRECT_PROGRAMS.filter((p) => active.has(p.id)).reduce((s, p) => s + sumDays(current, p.id as Channel).earnings, 0);

  const save = async (id: string, on: boolean, tag: string) => {
    const res = await saveProgramAction({ channel: id, on, tag });
    setError(res.ok ? null : res.error);
    return res.ok;
  };

  const toggle = async (id: string) => {
    const on = !active.has(id);
    const flip = (value: boolean) =>
      setActive((prev) => {
        const next = new Set(prev);
        if (value) next.add(id);
        else next.delete(id);
        return next;
      });
    flip(on);
    if (!(await save(id, on, tags[id] ?? ''))) flip(!on);
    else if (!on)
      setConnections((c) => {
        const next = { ...c };
        delete next[id];
        return next;
      });
  };

  const onTag = (id: string, v: string) => {
    setTags((t) => ({ ...t, [id]: v }));
    clearTimeout(timers.current[id]);
    timers.current[id] = setTimeout(() => save(id, true, v), 700);
  };

  return (
    <>
      <PageHeader
        title="Programas de afiliados"
        subtitle="Conecte a sua conta de cada programa. Os links saem com o seu rastreio: a comissão cai na sua conta do programa, não na Domu."
      />

      <div className="panel mb-5 grid divide-y divide-slate-100 sm:grid-cols-3 sm:divide-x sm:divide-y-0">
        <Stat label="Programas ligados" value={`${DIRECT_PROGRAMS.filter((p) => active.has(p.id)).length} de ${DIRECT_PROGRAMS.length}`} />
        <Stat label="Comissões em 30 dias" value={formatMetric(earnings, 'earnings')} />
        <div className="grid gap-1.5 p-5 text-xs text-slate-600">
          <span className="flex items-center gap-2">
            <RefreshCw className="h-4 w-4 text-emerald-600" aria-hidden /> Shopee: conecte o AppID e a Senha e as vendas entram sozinhas
          </span>
          <span className="flex items-center gap-2">
            <Link2 className="h-4 w-4 text-domu-blue" aria-hidden /> Outras lojas: cole o link em Produtos e traga as vendas para cá
          </span>
        </div>
      </div>

      <section className="panel mb-5 p-5 sm:p-6">
        <h2 className="font-display text-base font-bold text-domu-navy">Como funciona</h2>
        <p className="mt-1 text-sm text-slate-500">
          A Domu usa a sua conta de afiliado. Os produtos em alta vêm com o seu link, e cada compra gera comissão para você no programa (Shopee etc.).
        </p>
        <ol className="mt-4 grid gap-3 sm:grid-cols-3">
          {[
            { n: '1', t: 'Cadastre-se no programa', d: 'Use o botão de cada cartão para abrir o site oficial e se inscrever.' },
            {
              n: '2',
              t: 'Conecte aqui',
              d: 'Na Shopee: cole o AppID e a Senha da API (o guia do cartão mostra onde pegar). Nos outros, ligue o programa e cole o link por enquanto.',
            },
            { n: '3', t: 'Escolha os produtos', d: 'Em Produtos → Em alta, os itens da Shopee aparecem já com o seu link de afiliado.' },
          ].map((s) => (
            <li key={s.n} className="flex gap-3 rounded-lg bg-slate-50 p-4">
              <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-md bg-domu-blue text-sm font-bold text-white">{s.n}</span>
              <div>
                <p className="text-sm font-semibold text-domu-navy">{s.t}</p>
                <p className="mt-1 text-[13px] leading-relaxed text-slate-500">{s.d}</p>
              </div>
            </li>
          ))}
        </ol>
      </section>

      <div className="grid items-start gap-4 md:grid-cols-2 2xl:grid-cols-4">
        {DIRECT_PROGRAMS.map((p) => (
          <ProgramCard
            key={p.id}
            program={p}
            on={active.has(p.id)}
            onToggle={() => toggle(p.id)}
            tag={tags[p.id] ?? ''}
            onTag={(v) => onTag(p.id, v)}
            onTagSaved={(v) => setTags((t) => ({ ...t, [p.id]: v }))}
            history={history}
            connection={connections[p.id]}
            onConnection={(conn) => setConnections((c) => ({ ...c, [p.id]: conn }))}
            demo={demo}
          />
        ))}
      </div>

      <section className="panel mt-4 flex flex-col gap-4 p-5 sm:flex-row sm:items-center sm:p-6">
        <div className="flex shrink-0 -space-x-2">
          {(['HOTMART', 'MAGALU', 'SHEIN'] as Channel[]).map((c) => (
            <ChannelIcon key={c} channel={c} size={40} className="!rounded-lg ring-2 ring-white" />
          ))}
        </div>
        <div className="min-w-0 flex-1">
          <p className="font-display text-base font-bold text-domu-navy">Vende por outra loja?</p>
          <p className="mt-1 text-sm leading-relaxed text-slate-500">
            Hotmart, Magalu, Shein ou qualquer outra: cole o link de afiliado do produto em Produtos e ele entra na sua loja, com a sua comissão. As vendas dessas lojas você traz
            para cá em Vendas, para ver tudo num painel só.
          </p>
        </div>
        <div className="flex shrink-0 flex-wrap gap-2">
          <Link href="/painel/produtos" className="btn-dark h-10 min-h-0 text-[13px]">
            Colar um link
          </Link>
          <Link href="/painel/vendas" className="btn-ghost h-10 min-h-0 text-[13px]">
            Lançar venda
          </Link>
        </div>
      </section>
      {error && (
        <p className="mt-4 text-sm text-red-600" role="alert">
          {error}
        </p>
      )}
      <p className="mt-8 text-xs text-slate-400">
        {demo ? 'Demonstração: o que você ligar aqui não é gravado de verdade. ' : 'As chaves da API ficam cifradas no servidor. '}
        Link de outra loja também entra, como &quot;Outra loja&quot;. Os nomes e logos dos programas são marcas de seus donos.
      </p>
    </>
  );
}

function Stat({ label, value }: { label: string; value: string }) {
  return (
    <div className="p-5">
      <p className="text-xs font-medium text-slate-500">{label}</p>
      <p className="mt-1 font-display text-2xl font-bold tracking-tight text-domu-navy tabular-nums">{value}</p>
    </div>
  );
}

function ProgramCard({
  program,
  on,
  onToggle,
  tag,
  onTag,
  onTagSaved,
  history,
  connection,
  onConnection,
  demo,
}: {
  program: ChannelDef;
  on: boolean;
  onToggle: () => void;
  tag: string;
  onTag: (v: string) => void;
  onTagSaved: (v: string) => void;
  history: Day[];
  connection?: ProgramConnection;
  onConnection: (c: ProgramConnection) => void;
  demo: boolean;
}) {
  const id = program.id as Channel;
  const inputId = `tag-${id}`;
  const t = sumDays(periodDays(30, history).current, id);
  const steps = program.affiliateSteps?.length ? program.affiliateSteps : DEFAULT_STEPS;
  const connected = connection?.status === 'CONNECTED';
  const guide = guideFor(id);
  const mlTag = id === 'MERCADO_LIVRE' ? parseMlTag(tag) : null;
  const shopeeId = id === 'SHOPEE' ? parseShopeeId(tag) : null;
  const statusLabel =
    id === 'SHOPEE'
      ? connected
        ? 'Conta conectada · produtos com o seu link'
        : shopeeId
          ? 'ID de afiliado salvo · links da Shopee com a sua comissão'
          : on
            ? 'Falta conectar: cole um link gerado na Shopee ou a API'
            : 'Produtos e vendas automáticos'
      : id === 'AMAZON'
        ? on && tag.trim()
          ? 'Tag salva · links da Amazon com a sua comissão'
          : on
            ? 'Falta colar a sua tag de afiliado'
            : 'Comissão automática com a sua tag'
        : id === 'MERCADO_LIVRE'
          ? mlTag
            ? `Etiqueta ${mlTag.word} salva · links do ML com a sua comissão`
            : on
              ? 'Falta colar um link gerado no Mercado Livre'
              : 'Comissão automática com a sua etiqueta'
          : 'Por enquanto: cole o link · conexão direta em breve';

  return (
    <article className="panel relative flex flex-col overflow-hidden">
      <span aria-hidden className="h-1.5 w-full" style={{ background: program.color }} />
      <div className="flex items-center gap-4 p-5 pb-4">
        <ChannelIcon channel={id} size={48} className="!rounded-lg" />
        <div className="min-w-0 flex-1">
          <p className="font-display text-lg font-bold leading-tight text-domu-navy">{program.label}</p>
          <p className={`mt-0.5 text-xs ${connected || (id === 'AMAZON' && on && tag.trim()) || (on && mlTag) || (on && shopeeId) ? 'text-emerald-700' : 'text-slate-500'}`}>
            {statusLabel}
          </p>
          {guide && (
            <Link href={`/guias/${guide.slug}`} className="mt-1 inline-flex items-center gap-1 text-xs font-semibold text-domu-blue hover:underline">
              <BookOpen className="h-3.5 w-3.5" aria-hidden /> Como conectar (guia)
            </Link>
          )}
        </div>
        <button
          type="button"
          role="switch"
          aria-checked={on}
          aria-label={`Sou afiliado do ${program.label}`}
          onClick={onToggle}
          className={`relative h-7 w-12 shrink-0 rounded-md transition active:scale-95 ${on ? 'bg-domu-blue' : 'bg-slate-200'}`}
        >
          <span className={`absolute top-1 h-5 w-5 rounded-[4px] bg-white shadow transition-all ${on ? 'left-6' : 'left-1'}`} />
        </button>
      </div>

      {on ? (
        <>
          <dl className="mx-5 grid grid-cols-3 gap-2 border-t border-slate-100 pt-4 text-sm">
            <div>
              <dt className="text-[11px] text-slate-500">Vendas · 30 dias</dt>
              <dd className="mt-0.5 font-semibold text-domu-navy tabular-nums">{formatMetric(t.sales, 'sales')}</dd>
            </div>
            <div>
              <dt className="text-[11px] text-slate-500">Comissão</dt>
              <dd className="mt-0.5 font-semibold text-domu-navy tabular-nums">{formatMetric(t.earnings, 'earnings', true)}</dd>
            </div>
            <div>
              <dt className="text-[11px] text-slate-500">Conversão</dt>
              <dd className="mt-0.5 font-semibold text-domu-navy tabular-nums">{formatMetric(metricOf(t, 'conversion'), 'conversion')}</dd>
            </div>
          </dl>

          {id === 'SHOPEE' && (
            <ShopeeConnect
              connected={connected}
              failed={connection?.status === 'ERROR'}
              lastSync={connection?.lastSync ?? null}
              demo={demo}
              onConnected={() => onConnection({ status: 'CONNECTED', lastSync: new Date().toISOString() })}
              onDisconnected={() => onConnection({ status: 'LINK', lastSync: null })}
            />
          )}
          {id === 'SHOPEE' && !connected && <ShopeeLinkField saved={shopeeId} onSaved={onTagSaved} />}

          {id === 'AMAZON' ? (
            <label htmlFor={inputId} className="mt-auto grid gap-1.5 p-5 pt-4 text-xs font-medium text-slate-600">
              Sua tag de afiliado da Amazon
              <input id={inputId} value={tag} onChange={(e) => onTag(e.target.value)} placeholder="Ex.: sualoja-20" autoComplete="off" className={inputClass} />
              <span className="font-normal leading-relaxed text-slate-500">
                Fica no Portal de Associados, no canto de cima. Colocamos a tag nos links da Amazon que você colar sem ela, para a comissão ser sua.
              </span>
            </label>
          ) : id === 'MERCADO_LIVRE' ? (
            <>
              <MlLinkField saved={mlTag?.word ?? null} onSaved={onTagSaved} />
              <p className="mx-5 mb-4 rounded-md bg-slate-50 p-3 text-[12px] leading-relaxed text-slate-600">
                Aqui é a sua conta de <strong className="font-semibold text-domu-navy">afiliado</strong>: comissão nos produtos de outros vendedores. Vende no Mercado Livre com
                anúncios seus?{' '}
                <Link href="/painel/produtos?origem=ml" className="font-semibold text-domu-blue hover:underline">
                  Conecte a sua loja de vendedor em Produtos
                </Link>
                .
              </p>
            </>
          ) : (
            <span className="mt-auto" />
          )}
          {program.affiliateUrl && (
            <div className="border-t border-slate-100 px-5 pb-5">
              <a
                href={program.affiliateUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex min-h-[40px] items-center gap-1.5 text-[13px] font-semibold text-domu-blue hover:underline"
              >
                Abrir painel do {program.label} <ExternalLink className="h-3.5 w-3.5" aria-hidden />
              </a>
            </div>
          )}
        </>
      ) : (
        <div className="mx-5 mb-5 mt-auto border-t border-slate-100 pt-4">
          <p className="text-sm font-medium text-domu-navy">Ainda não é afiliado?</p>
          <ol className="mt-2 grid gap-1.5 text-[13px] leading-snug text-slate-500">
            {steps.map((step, i) => (
              <li key={step} className="flex gap-2">
                <span className="font-semibold text-slate-400">{i + 1}.</span>
                <span>{step}</span>
              </li>
            ))}
          </ol>
          {program.affiliateUrl ? (
            <a href={program.affiliateUrl} target="_blank" rel="noopener noreferrer" className="btn-primary mt-4 h-10 min-h-0 w-full text-[13px]">
              Cadastrar no {program.label} <ExternalLink className="h-3.5 w-3.5" aria-hidden />
            </a>
          ) : (
            <p className="mt-3 text-[13px] text-slate-500">Procure o programa de afiliados do {program.label} e, depois de aprovado, ligue aqui.</p>
          )}
        </div>
      )}
    </article>
  );
}

/** Mercado Livre: cola um link gerado no ML e a etiqueta vai para todos os links de produto do ML. */
function MlLinkField({ saved, onSaved }: { saved: string | null; onSaved: (tag: string) => void }) {
  const [link, setLink] = useState('');
  const [msg, setMsg] = useState<{ ok: boolean; text: string } | null>(null);
  const [pending, start] = useTransition();
  const save = () =>
    start(async () => {
      const res = await saveMlLinkAction({ link });
      if (!res.ok) return setMsg({ ok: false, text: res.error });
      onSaved(res.tag);
      setLink('');
      setMsg({ ok: true, text: res.updated ? `Pronto: ${res.updated} produto(s) do ML já estão com a sua etiqueta.` : 'Pronto: os links do ML vão com a sua etiqueta.' });
    });
  return (
    <div className="mt-auto grid gap-1.5 p-5 pt-4 text-xs font-medium text-slate-600">
      <label htmlFor="ml-link">{saved ? 'Trocar a etiqueta (cole outro link gerado no ML)' : 'Cole um link gerado no Mercado Livre'}</label>
      <div className="flex gap-2">
        <input id="ml-link" value={link} onChange={(e) => setLink(e.target.value)} placeholder="https://meli.la/..." autoComplete="off" className={inputClass} />
        <button type="button" onClick={save} disabled={pending || !link.trim()} className="btn-primary h-10 min-h-0 shrink-0 px-4 text-[13px] disabled:opacity-60">
          {pending ? <Loader2 className="h-4 w-4 animate-spin" aria-hidden /> : 'Salvar'}
        </button>
      </div>
      <span className="font-normal leading-relaxed text-slate-500">
        Basta um link: no ML, abra qualquer produto, toque em Compartilhar e copie o link. Tiramos dele a sua etiqueta e colocamos em todos os produtos do ML da sua loja.
      </span>
      {msg && <span className={`font-normal ${msg.ok ? 'text-emerald-700' : 'text-red-600'}`}>{msg.text}</span>}
    </div>
  );
}

/** Shopee sem a API: cola um link gerado no portal de afiliados e o ID vai para todos os links da Shopee. */
function ShopeeLinkField({ saved, onSaved }: { saved: string | null; onSaved: (tag: string) => void }) {
  const [link, setLink] = useState('');
  const [msg, setMsg] = useState<{ ok: boolean; text: string } | null>(null);
  const [pending, start] = useTransition();
  const save = () =>
    start(async () => {
      const res = await saveShopeeLinkAction({ link });
      if (!res.ok) return setMsg({ ok: false, text: res.error });
      onSaved(res.tag);
      setLink('');
      setMsg({ ok: true, text: res.updated ? `Pronto: ${res.updated} produto(s) da Shopee já estão com o seu ID.` : 'Pronto: os links da Shopee vão com o seu ID de afiliado.' });
    });
  return (
    <div className="grid gap-1.5 border-t border-slate-100 p-5 pt-4 text-xs font-medium text-slate-600">
      <label htmlFor="shopee-link">{saved ? `ID de afiliado ${saved} salvo. Para trocar, cole outro link` : 'Ainda sem a API? Cole um link gerado na Shopee'}</label>
      <div className="flex gap-2">
        <input id="shopee-link" value={link} onChange={(e) => setLink(e.target.value)} placeholder="https://s.shopee.com.br/..." autoComplete="off" className={inputClass} />
        <button type="button" onClick={save} disabled={pending || !link.trim()} className="btn-primary h-10 min-h-0 shrink-0 px-4 text-[13px] disabled:opacity-60">
          {pending ? <Loader2 className="h-4 w-4 animate-spin" aria-hidden /> : 'Salvar'}
        </button>
      </div>
      <span className="font-normal leading-relaxed text-slate-500">
        Basta um link: no portal de afiliados da Shopee, gere o link de qualquer produto e cole aqui. Tiramos dele o seu ID e colocamos em todos os produtos da Shopee da sua loja,
        já com a sua comissão. Quando a sua API for liberada, conecte acima.
      </span>
      {msg && <span className={`font-normal ${msg.ok ? 'text-emerald-700' : 'text-red-600'}`}>{msg.text}</span>}
    </div>
  );
}

function ShopeeConnect({
  connected,
  failed = false,
  lastSync,
  demo,
  onConnected,
  onDisconnected,
}: {
  connected: boolean;
  failed?: boolean;
  lastSync: string | null;
  demo: boolean;
  onConnected: () => void;
  onDisconnected: () => void;
}) {
  const router = useRouter();
  const [appId, setAppId] = useState('');
  const [secret, setSecret] = useState('');
  const [msg, setMsg] = useState<string | null>(null);
  const [err, setErr] = useState<string | null>(null);
  const [pending, start] = useTransition();
  const [doing, setDoing] = useState<'connect' | 'sync' | null>(null);

  const connect = () => {
    setErr(null);
    setMsg(null);
    setDoing('connect');
    start(async () => {
      const r = await connectShopeeAction({ appId, secret });
      if (!r.ok) return setErr(r.error);
      setSecret('');
      setAppId('');
      setMsg(r.demo ? 'Chaves conferidas (demonstração: nada gravado).' : 'Shopee conectada. Os produtos em alta já usam o seu link de afiliado.');
      onConnected();
      router.refresh();
    });
  };

  const syncNow = () => {
    setErr(null);
    setMsg(null);
    setDoing('sync');
    start(async () => {
      const r = await syncShopeeNowAction();
      if (!r.ok) return setErr(r.error);
      setMsg(r.message);
      router.refresh();
    });
  };

  const disconnect = () => {
    setErr(null);
    setMsg(null);
    setDoing(null);
    start(async () => {
      const r = await disconnectShopeeAction();
      if (!r.ok) return setErr(r.error);
      setMsg('API desconectada. O programa continua ligado para colar link.');
      onDisconnected();
      router.refresh();
    });
  };

  return (
    <div className="mx-5 mt-4 rounded-lg bg-slate-50 p-4">
      <p className="text-sm font-semibold text-domu-navy">Conecte sua conta da Shopee</p>
      <p className="mt-1 text-[13px] leading-relaxed text-slate-500">
        Pegue o AppID e a Senha no{' '}
        <a href="https://affiliate.shopee.com.br/open_api" target="_blank" rel="noopener noreferrer" className="font-medium text-domu-blue hover:underline">
          portal Open API da Shopee
        </a>
        . Com a conta conectada, os produtos entram com o seu link de afiliado e as vendas e comissões aparecem aqui sozinhas.
      </p>

      {connected ? (
        <div className="mt-3 flex flex-wrap items-center gap-2">
          <span className="inline-flex items-center gap-1.5 rounded-md bg-emerald-50 px-2.5 py-1 text-[13px] font-semibold text-emerald-800">
            <Check className="h-3.5 w-3.5" aria-hidden /> Conectada
          </span>
          <Link href="/painel/produtos?aba=alta" className="text-[13px] font-semibold text-domu-blue hover:underline">
            Ver produtos em alta
          </Link>
          <button type="button" onClick={disconnect} disabled={pending} className="ml-auto text-[13px] font-semibold text-slate-500 hover:text-red-600 disabled:opacity-60">
            Desconectar API
          </button>
          <div className="mt-2 flex w-full flex-wrap items-center justify-between gap-2 border-t border-slate-200 pt-3">
            <p className="text-[12px] text-slate-500">
              Vendas e preços se atualizam sozinhos a cada 6 horas.
              {lastSync && <> Última vez: {new Date(lastSync).toLocaleString('pt-BR', { day: '2-digit', month: '2-digit', hour: '2-digit', minute: '2-digit' })}.</>}
            </p>
            <button type="button" onClick={syncNow} disabled={pending} className="btn-ghost h-9 min-h-0 text-[13px] disabled:opacity-60">
              {pending ? <Loader2 className="h-3.5 w-3.5 animate-spin" aria-hidden /> : <RefreshCw className="h-3.5 w-3.5" aria-hidden />}
              Atualizar vendas agora
            </button>
            {pending && doing === 'sync' && (
              <BusyStatus
                className="w-full"
                expected={15}
                messages={['Falando com a Shopee…', 'Buscando as vendas…', 'Atualizando os preços dos produtos…', 'Trocando os links pelos seus…']}
              />
            )}
          </div>
        </div>
      ) : (
        <div className="mt-3 grid gap-2">
          {failed && (
            <p className="rounded-md bg-red-50 px-3 py-2 text-[13px] text-red-700" role="alert">
              A Shopee recusou as chaves salvas. Gere de novo no portal Open API e conecte outra vez.
            </p>
          )}
          <input value={appId} onChange={(e) => setAppId(e.target.value)} placeholder="AppID" aria-label="AppID" autoComplete="off" className={inputClass} />
          <input
            value={secret}
            onChange={(e) => setSecret(e.target.value)}
            placeholder="Senha (Secret)"
            aria-label="Senha da API (Secret)"
            type="password"
            autoComplete="off"
            className={inputClass}
          />
          <button type="button" onClick={connect} disabled={pending || !appId.trim() || !secret.trim()} className="btn-primary h-10 min-h-0 text-[13px] disabled:opacity-60">
            {pending && <Loader2 className="h-3.5 w-3.5 animate-spin" aria-hidden />}
            {pending ? 'Conectando…' : 'Conectar minha conta Shopee'}
          </button>
          {pending && doing === 'connect' && (
            <BusyStatus
              expected={20}
              messages={['Conferindo as chaves com a Shopee…', 'Buscando as vendas dos últimos 90 dias…', 'Trocando os links dos produtos pelos seus…', 'Atualizando os preços…']}
            />
          )}
          {demo && <p className="text-[12px] text-slate-500">Modo demonstração: dá para testar o formulário; a API de verdade precisa do banco e da CREDENTIALS_KEY.</p>}
        </div>
      )}
      {err && (
        <p className="mt-2 text-[13px] text-red-600" role="alert">
          {err}
        </p>
      )}
      {msg && !err && (
        <p className="mt-2 text-[13px] text-emerald-700" role="status">
          {msg}
        </p>
      )}
    </div>
  );
}
