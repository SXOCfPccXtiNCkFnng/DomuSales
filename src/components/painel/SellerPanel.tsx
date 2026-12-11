'use client';

import { useState, useTransition } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { ExternalLink, RefreshCw } from 'lucide-react';
import { ChannelIcon } from '@/components/brand';
import { BusyStatus } from '@/components/painel/BusyStatus';
import { brl } from '@/lib/demo';
import { addListingToStoreAction, disconnectSellerAction, syncSellerAction } from '@/lib/seller/actions';
import { SELLER_PROVIDERS, type SellerProvider } from '@/lib/seller/providers';
import type { SellerListing, SellerState } from '@/lib/seller/queries';

type StoreRef = { slug: string; name: string };

function notices(provider: SellerProvider): Record<string, { ok: boolean; text: string }> {
  const p = SELLER_PROVIDERS[provider];
  return {
    ok: { ok: true, text: `Loja ${p.de} conectada. Os seus anúncios estão chegando: atualize a página em alguns segundos.` },
    cancelado: { ok: false, text: `A conexão foi cancelada ${p.no}.` },
    expirou: { ok: false, text: 'A conexão demorou demais. Tente de novo.' },
    erro: { ok: false, text: `${provider === 'SHOPEE' ? 'A Shopee' : 'O Mercado Livre'} não confirmou a conexão. Tente de novo.` },
    'outra-conta': { ok: false, text: `Essa loja ${p.de} já está ligada a outra conta da Domu Sales.` },
    principal: { ok: false, text: 'Você entrou com uma conta principal de várias lojas. Conecte uma loja por vez, entrando com a conta da loja.' },
    'sem-app': { ok: false, text: `A conexão ${p.com} ainda não está liberada. Avisamos quando estiver.` },
    demo: { ok: false, text: `Na demonstração não dá para conectar a loja ${p.de}.` },
  };
}

/** Conexão com a loja do vendedor (ML ou Shopee): conectar, atualizar e desconectar. */
export function SellerConnectCard({ state, demo, notice }: { state: SellerState; demo: boolean; notice?: string }) {
  const router = useRouter();
  const p = SELLER_PROVIDERS[state.provider];
  const [msg, setMsg] = useState<{ ok: boolean; text: string } | null>(notice ? (notices(state.provider)[notice] ?? null) : null);
  const [confirmOff, setConfirmOff] = useState(false);
  const [pending, start] = useTransition();
  const [syncing, setSyncing] = useState(false);
  const fmt = new Intl.DateTimeFormat('pt-BR', { day: '2-digit', month: '2-digit', hour: '2-digit', minute: '2-digit', timeZone: 'America/Sao_Paulo' });

  const sync = () => {
    setSyncing(true);
    start(async () => {
      const r = await syncSellerAction(state.provider);
      setMsg(r.ok ? { ok: true, text: r.message } : { ok: false, text: r.error });
      setSyncing(false);
      router.refresh();
    });
  };
  const off = () => {
    if (!confirmOff) return setConfirmOff(true);
    setConfirmOff(false);
    start(async () => {
      const r = await disconnectSellerAction(state.provider);
      setMsg(r.ok ? { ok: true, text: r.message } : { ok: false, text: r.error });
      router.refresh();
    });
  };

  const linked = state.connected || state.failed;
  const label = `Conectar minha loja ${p.short === 'ML' ? 'do ML' : p.de}`;
  return (
    <section className="panel mt-4 flex flex-col gap-4 p-5 lg:flex-row lg:items-center">
      <ChannelIcon channel={p.icon} size={48} className="!rounded-lg" />
      <div className="min-w-0 flex-1">
        <p className="font-display text-lg font-bold leading-tight text-domu-navy">
          {state.connected ? `Sua loja ${p.no}${state.nickname ? `: ${state.nickname}` : ''}` : `Sua loja de vendedor ${p.no}`}
        </p>
        <p className="mt-1 text-sm leading-relaxed text-slate-500">
          {state.connected
            ? `${state.listings.length.toLocaleString('pt-BR')} anúncios ativos e pausados. Preço, foto e vendas se atualizam sozinhos a cada 6 horas${state.lastSync ? ` (última vez: ${fmt.format(new Date(state.lastSync))})` : ''}.`
            : state.failed
              ? (state.error ?? `${provider(state.provider)} pediu para conectar de novo.`)
              : `Para quem vende ${p.no} com anúncios próprios. Entre com a sua conta de vendedor: todos os anúncios aparecem aqui, você escolhe quais vão para a loja, e as vendas ${p.de} entram no seu painel.`}
        </p>
        <p className="mt-1.5 text-[12px] text-slate-500">
          É afiliado {p.de} (ganha comissão divulgando produtos de outros)? Isso fica em{' '}
          <Link href="/painel/programas" className="font-semibold text-domu-blue hover:underline">
            Programas
          </Link>
          , não aqui.
        </p>
        {pending && syncing && (
          <BusyStatus
            className="mt-3"
            expected={20}
            messages={[
              `Falando com ${state.provider === 'SHOPEE' ? 'a Shopee' : 'o Mercado Livre'}…`,
              'Trazendo os anúncios…',
              'Atualizando preços e fotos…',
              'Buscando os pedidos pagos…',
            ]}
          />
        )}
        {msg && !(pending && syncing) && (
          <p role="status" className={`mt-2 text-[13px] ${msg.ok ? 'text-emerald-700' : 'text-red-600'}`}>
            {msg.text}
          </p>
        )}
      </div>
      <div className="flex shrink-0 flex-wrap gap-2">
        {state.connected && (
          <button type="button" onClick={sync} disabled={pending} className="btn-ghost h-10 min-h-0 text-[13px] disabled:opacity-60">
            <RefreshCw className={`h-4 w-4 ${pending ? 'animate-spin' : ''}`} aria-hidden /> {pending ? 'Atualizando…' : 'Atualizar agora'}
          </button>
        )}
        {!state.connected && !demo && !state.configured && !state.failed ? (
          <span className="inline-flex h-10 items-center rounded-md bg-amber-50 px-3 text-[13px] font-semibold text-amber-800">
            Em desenvolvimento · aguardando aprovação {state.provider === 'SHOPEE' ? 'da Shopee' : 'do Mercado Livre'}
          </span>
        ) : null}
        {!state.connected &&
          (state.configured || demo || state.failed) &&
          (demo ? (
            <span className="btn-dark h-10 min-h-0 cursor-not-allowed text-[13px] opacity-60">{label}</span>
          ) : (
            // Navegação completa: a rota manda para o login oficial da plataforma.
            // eslint-disable-next-line @next/next/no-html-link-for-pages
            <a href={p.connectPath} className="btn-dark h-10 min-h-0 text-[13px]">
              {state.failed ? 'Conectar de novo' : label}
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

const provider = (id: SellerProvider) => (id === 'SHOPEE' ? 'A Shopee' : 'O Mercado Livre');

function ListingCard({ provider: prov, l, stores }: { provider: SellerProvider; l: SellerListing; stores: StoreRef[] }) {
  const router = useRouter();
  const p = SELLER_PROVIDERS[prov];
  const free = stores.filter((s) => !l.stores.some((x) => x.slug === s.slug));
  const [target, setTarget] = useState(free[0]?.slug ?? '');
  const [msg, setMsg] = useState<{ ok: boolean; text: string } | null>(null);
  const [pending, start] = useTransition();

  const add = () =>
    start(async () => {
      const r = await addListingToStoreAction(prov, l.id, target);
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
        {l.status === 'paused' && (
          <span className="absolute left-2 top-2 rounded bg-amber-100 px-1.5 py-0.5 text-[10px] font-semibold text-amber-800">
            {prov === 'SHOPEE' ? 'Escondido na Shopee' : 'Pausado no ML'}
          </span>
        )}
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
            Ver {p.no} <ExternalLink className="h-3.5 w-3.5" aria-hidden />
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

/** Grade de anúncios da loja do vendedor. */
export function SellerListings({ provider: prov, listings, stores, title }: { provider: SellerProvider; listings: SellerListing[]; stores: StoreRef[]; title?: string }) {
  if (!listings.length) return null;
  return (
    <>
      {title && <p className="mt-8 text-sm font-semibold text-domu-navy">{title}</p>}
      <div className="mt-4 grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5 2xl:grid-cols-6">
        {listings.map((l) => (
          <ListingCard key={l.id} provider={prov} l={l} stores={stores} />
        ))}
      </div>
    </>
  );
}
