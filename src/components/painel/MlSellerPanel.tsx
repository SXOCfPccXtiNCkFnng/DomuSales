'use client';

import { useState, useTransition } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { ExternalLink, RefreshCw } from 'lucide-react';
import { ChannelIcon } from '@/components/brand';
import { brl } from '@/lib/demo';
import { addListingToStoreAction, disconnectMlSellerAction, syncMlSellerAction } from '@/lib/mercadolivre/actions';
import type { MlListing, MlSellerState } from '@/lib/mercadolivre/queries';

type StoreRef = { slug: string; name: string };

const NOTICES: Record<string, { ok: boolean; text: string }> = {
  ok: { ok: true, text: 'Conta do Mercado Livre conectada. Os seus anúncios estão chegando: atualize a página em alguns segundos.' },
  cancelado: { ok: false, text: 'A conexão foi cancelada no Mercado Livre.' },
  expirou: { ok: false, text: 'A conexão demorou demais. Tente de novo.' },
  erro: { ok: false, text: 'O Mercado Livre não confirmou a conexão. Tente de novo.' },
  'outra-conta': { ok: false, text: 'Essa conta do Mercado Livre já está ligada a outra conta da Domu Sales.' },
  'sem-app': { ok: false, text: 'A conexão com o Mercado Livre ainda não está liberada. Avisamos quando estiver.' },
  demo: { ok: false, text: 'Na demonstração não dá para conectar o Mercado Livre.' },
};

/** Conexão com a loja do vendedor no ML: conectar, atualizar e desconectar. */
export function MlConnectCard({ ml, demo, notice }: { ml: MlSellerState; demo: boolean; notice?: string }) {
  const router = useRouter();
  const [msg, setMsg] = useState<{ ok: boolean; text: string } | null>(notice ? (NOTICES[notice] ?? null) : null);
  const [confirmOff, setConfirmOff] = useState(false);
  const [pending, start] = useTransition();
  const fmt = new Intl.DateTimeFormat('pt-BR', { day: '2-digit', month: '2-digit', hour: '2-digit', minute: '2-digit', timeZone: 'America/Sao_Paulo' });

  const sync = () =>
    start(async () => {
      const r = await syncMlSellerAction();
      setMsg(r.ok ? { ok: true, text: r.message } : { ok: false, text: r.error });
      router.refresh();
    });
  const off = () => {
    if (!confirmOff) return setConfirmOff(true);
    setConfirmOff(false);
    start(async () => {
      const r = await disconnectMlSellerAction();
      setMsg(r.ok ? { ok: true, text: r.message } : { ok: false, text: r.error });
      router.refresh();
    });
  };

  const linked = ml.connected || ml.failed;
  return (
    <section className="panel mt-4 flex flex-col gap-4 p-5 lg:flex-row lg:items-center">
      <ChannelIcon channel="MERCADO_LIVRE" size={48} className="!rounded-lg" />
      <div className="min-w-0 flex-1">
        <p className="font-display text-lg font-bold leading-tight text-domu-navy">
          {ml.connected ? `Sua loja no Mercado Livre${ml.nickname ? `: ${ml.nickname}` : ''}` : 'Sua loja de vendedor no Mercado Livre'}
        </p>
        <p className="mt-1 text-sm leading-relaxed text-slate-500">
          {ml.connected
            ? `${ml.listings.length.toLocaleString('pt-BR')} anúncios ativos e pausados. Preço, foto e vendas se atualizam sozinhos a cada 6 horas${ml.lastSync ? ` (última vez: ${fmt.format(new Date(ml.lastSync))})` : ''}.`
            : ml.failed
              ? (ml.error ?? 'O Mercado Livre pediu para conectar de novo.')
              : 'Para quem vende no Mercado Livre com anúncios próprios. Entre com a sua conta de vendedor: todos os anúncios aparecem aqui, você escolhe quais vão para a loja, e as vendas do ML entram no seu painel.'}
        </p>
        <p className="mt-1.5 text-[12px] text-slate-500">
          É afiliado do ML (ganha comissão divulgando produtos de outros)? Isso fica em{' '}
          <Link href="/painel/programas" className="font-semibold text-domu-blue hover:underline">
            Programas
          </Link>
          , não aqui.
        </p>
        {msg && (
          <p role="status" className={`mt-2 text-[13px] ${msg.ok ? 'text-emerald-700' : 'text-red-600'}`}>
            {msg.text}
          </p>
        )}
      </div>
      <div className="flex shrink-0 flex-wrap gap-2">
        {ml.connected && (
          <button type="button" onClick={sync} disabled={pending} className="btn-ghost h-10 min-h-0 text-[13px] disabled:opacity-60">
            <RefreshCw className={`h-4 w-4 ${pending ? 'animate-spin' : ''}`} aria-hidden /> {pending ? 'Atualizando…' : 'Atualizar agora'}
          </button>
        )}
        {!ml.connected &&
          (demo ? (
            <span className="btn-dark h-10 min-h-0 cursor-not-allowed text-[13px] opacity-60">Conectar minha loja do ML</span>
          ) : (
            // Navegação completa: a rota manda para o login do Mercado Livre.
            // eslint-disable-next-line @next/next/no-html-link-for-pages
            <a href="/api/mercadolivre/conectar" className="btn-dark h-10 min-h-0 text-[13px]">
              {ml.failed ? 'Conectar de novo' : 'Conectar minha loja do ML'}
            </a>
          ))}
        {linked && (
          <button type="button" onClick={off} disabled={pending} className="btn-ghost h-10 min-h-0 text-[13px] text-red-600 disabled:opacity-60">
            {confirmOff ? 'Confirmar: desconectar' : 'Desconectar'}
          </button>
        )}
      </div>
    </section>
  );
}

function ListingCard({ l, stores }: { l: MlListing; stores: StoreRef[] }) {
  const router = useRouter();
  const free = stores.filter((s) => !l.stores.some((x) => x.slug === s.slug));
  const [target, setTarget] = useState(free[0]?.slug ?? '');
  const [msg, setMsg] = useState<{ ok: boolean; text: string } | null>(null);
  const [pending, start] = useTransition();

  const add = () =>
    start(async () => {
      const r = await addListingToStoreAction(l.id, target);
      setMsg(r.ok ? { ok: true, text: r.message } : { ok: false, text: r.error });
      if (r.ok) router.refresh();
    });

  return (
    <div className="panel flex flex-col p-3">
      <div className="relative aspect-square overflow-hidden rounded-md bg-slate-50">
        {l.image ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img src={l.image} alt="" loading="lazy" className="h-full w-full object-contain" />
        ) : (
          <div className="flex h-full items-center justify-center text-xs text-slate-400">Sem foto</div>
        )}
        {l.status === 'paused' && <span className="absolute left-2 top-2 rounded bg-amber-100 px-1.5 py-0.5 text-[10px] font-semibold text-amber-800">Pausado no ML</span>}
      </div>
      <p className="mt-3 line-clamp-2 min-h-[2.5rem] text-sm font-medium leading-snug text-slate-800">{l.title}</p>
      <div className="mt-2 flex items-end justify-between gap-2">
        <p className="font-display text-lg font-bold text-domu-navy">{brl(l.price)}</p>
        {l.oldPrice && <span className="text-[11px] text-slate-400 line-through">{brl(l.oldPrice)}</span>}
      </div>
      <p className="text-xs text-slate-500">
        {l.sold ? `${l.sold.toLocaleString('pt-BR')} vendidos` : 'Sem vendas ainda'}
        {l.available !== null ? ` · ${l.available.toLocaleString('pt-BR')} em estoque` : ''}
      </p>
      {l.stores.length > 0 && <p className="mt-0.5 truncate text-[11px] font-medium text-emerald-700">Na loja: {l.stores.map((s) => s.name).join(', ')}</p>}
      <div className="mt-auto pt-3">
        {stores.length === 0 ? (
          <Link href="/painel/lojas/nova" className="btn-dark h-10 min-h-0 w-full text-xs">
            Criar loja
          </Link>
        ) : free.length === 0 ? (
          <a href={l.permalink} target="_blank" rel="noopener noreferrer" className="btn-ghost h-10 min-h-0 w-full text-xs">
            Ver no Mercado Livre <ExternalLink className="h-3.5 w-3.5" aria-hidden />
          </a>
        ) : (
          <div className="grid gap-2">
            {free.length > 1 && (
              <select
                aria-label="Em qual loja"
                value={target}
                onChange={(e) => setTarget(e.target.value)}
                className="h-9 w-full rounded-md bg-white px-2 text-xs text-domu-ink ring-1 ring-slate-200"
              >
                {free.map((s) => (
                  <option key={s.slug} value={s.slug}>
                    {s.name}
                  </option>
                ))}
              </select>
            )}
            <button type="button" onClick={add} disabled={pending || !target} className="btn-dark h-10 min-h-0 w-full text-xs disabled:opacity-60">
              {pending ? 'Colocando…' : free.length === 1 && stores.length > 1 ? `Colocar em ${free[0].name}` : 'Colocar na loja'}
            </button>
          </div>
        )}
        {msg && <p className={`mt-1.5 text-[11px] ${msg.ok ? 'text-emerald-700' : 'text-red-600'}`}>{msg.text}</p>}
      </div>
    </div>
  );
}

/** Grade de anúncios do ML. */
export function MlListings({ listings, stores, title }: { listings: MlListing[]; stores: StoreRef[]; title?: string }) {
  if (!listings.length) return null;
  return (
    <>
      {title && <p className="mt-8 text-sm font-semibold text-domu-navy">{title}</p>}
      <div className="mt-4 grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5 2xl:grid-cols-6">
        {listings.map((l) => (
          <ListingCard key={l.id} l={l} stores={stores} />
        ))}
      </div>
    </>
  );
}
