'use client';

import { PLANS } from '@/lib/plans';
import { useEffect, useState, useTransition } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { Check, Copy, ExternalLink, Eye, MousePointerClick, Package, Palette, Plus, Send, ShoppingBag, Trash2 } from 'lucide-react';
import { ChannelIcon, ProductThumb } from '@/components/brand';
import { PageHeader } from '@/components/painel/ui';
import { DEMO_STORAGE_KEY, StorePreview } from '@/components/painel/StoreWizard';
import ShareKit from '@/components/painel/ShareKit';
import { deleteStoreAction, setStorePublishedAction } from '@/lib/painel/actions';
import type { StoreOverview } from '@/lib/painel/queries';
import type { DraftProduct } from '@/lib/store/rules';
import type { HeroStyle, StoreFont } from '@/lib/store/look';

type LocalStore = {
  slug: string;
  name: string;
  tagline: string;
  color: string;
  published: boolean;
  products: DraftProduct[];
  headline?: string;
  heroImage?: string;
  heroStyle?: HeroStyle;
  font?: StoreFont;
};

const APP_URL = (process.env.NEXT_PUBLIC_APP_URL || 'https://sales.domutech.digital').replace(/\/$/, '');
const HOST = APP_URL.replace(/^https?:\/\//, '');

export default function StoresView({ stores, demo, maxStores, planName }: { stores: StoreOverview[]; demo: boolean; maxStores: number | null; planName: string }) {
  const [local, setLocal] = useState<LocalStore[]>([]);
  const [share, setShare] = useState<{ name: string; slug: string; hasOwn: boolean; affiliate: boolean; published: boolean } | null>(null);
  // Lojas criadas na demonstração (guardadas só neste navegador).
  useEffect(() => {
    if (!demo) return;
    const read = () => {
      try {
        setLocal(JSON.parse(localStorage.getItem(DEMO_STORAGE_KEY) || '[]'));
      } catch {
        setLocal([]);
      }
    };
    read();
    window.addEventListener('storage', read);
    window.addEventListener('focus', read);
    return () => {
      window.removeEventListener('storage', read);
      window.removeEventListener('focus', read);
    };
  }, [demo]);
  const removeLocal = (slug: string) => {
    const next = local.filter((s) => s.slug !== slug);
    setLocal(next);
    localStorage.setItem(DEMO_STORAGE_KEY, JSON.stringify(next));
  };
  const atLimit = maxStores !== null && stores.length >= maxStores;

  return (
    <>
      <PageHeader
        title="Minhas lojas"
        subtitle="Cada loja tem seu endereço para colocar na bio, no status e nos vídeos."
        action={
          atLimit ? undefined : (
            <Link href="/painel/lojas/nova" className="btn-primary">
              <Plus className="h-4 w-4" aria-hidden /> Criar loja
            </Link>
          )
        }
      />
      <div className="grid gap-4">
        {local.map((s) => (
          <article key={s.slug} className="panel grid overflow-hidden lg:grid-cols-[minmax(0,420px)_minmax(0,1fr)]">
            <div className="bg-slate-50 p-4">
              <StorePreview
                name={s.name}
                slug={s.slug}
                tagline={s.tagline}
                color={s.color}
                products={s.products}
                headline={s.headline}
                heroImage={s.heroImage}
                heroStyle={s.heroStyle}
                font={s.font}
              />
            </div>
            <div className="flex flex-col p-6">
              <span className={`w-fit rounded-md px-2 py-1 text-[11px] font-semibold ${s.published ? 'bg-emerald-50 text-emerald-700' : 'bg-slate-100 text-slate-600'}`}>
                {s.published ? 'No ar (demonstração)' : 'Rascunho'}
              </span>
              <p className="mt-3 font-display text-2xl font-extrabold tracking-tight text-domu-navy">{s.name}</p>
              <p className="mt-1 text-sm text-slate-500">
                {HOST}/{s.slug} · {s.products.length} produtos
              </p>
              <p className="mt-4 text-sm text-slate-500">Criada no modo demonstração: fica guardada só neste navegador até o banco ser ligado.</p>
              <div className="mt-auto flex flex-wrap gap-2 pt-5">
                <Link href={`/painel/lojas/${s.slug}/editar?passo=produtos`} className="btn-dark">
                  <Package className="h-4 w-4" aria-hidden /> Produtos
                </Link>
                <Link href={`/painel/lojas/${s.slug}/editar`} className="btn-ghost">
                  <Palette className="h-4 w-4" aria-hidden /> Editar loja
                </Link>
                <button
                  type="button"
                  onClick={() =>
                    setShare({
                      name: s.name,
                      slug: s.slug,
                      hasOwn: s.products.some((p) => p.source === 'own'),
                      affiliate: s.products.some((p) => p.source !== 'own'),
                      published: s.published,
                    })
                  }
                  className="btn-ghost"
                >
                  <Send className="h-4 w-4" aria-hidden /> Divulgar
                </button>
                <button type="button" onClick={() => removeLocal(s.slug)} className="btn-ghost">
                  Apagar esta loja de teste
                </button>
              </div>
            </div>
          </article>
        ))}
        {stores.map((s) => (
          <StoreRow
            key={s.slug}
            store={s}
            demo={demo}
            onShare={() =>
              setShare({
                name: s.name,
                slug: s.slug,
                hasOwn: s.channels.includes('ESTOQUE_PROPRIO'),
                affiliate: s.channels.some((ch) => ch !== 'ESTOQUE_PROPRIO' && ch !== 'ML_LOJA' && ch !== 'SHOPEE_LOJA'),
                published: s.published,
              })
            }
          />
        ))}
        {atLimit ? (
          <div className="rounded-lg border-2 border-dashed border-slate-300 p-6 text-sm text-slate-500">
            O plano {planName} libera {maxStores === 1 ? '1 loja' : `${maxStores} lojas`}.{' '}
            <Link href="/painel/configuracoes#plano" className="font-semibold text-domu-blue hover:underline">
              {(() => {
                const up = PLANS.find((p) => p.stores > (maxStores ?? Infinity));
                if (!up) return null;
                return Number.isFinite(up.stores) ? `No ${up.name} você tem até ${up.stores}.` : `No ${up.name} as lojas não têm limite.`;
              })()}
            </Link>
          </div>
        ) : (
          <Link
            href="/painel/lojas/nova"
            className="flex min-h-[120px] items-center justify-center gap-3 rounded-lg border-2 border-dashed border-slate-300 text-sm font-semibold text-slate-500 transition hover:border-domu-blue hover:bg-white hover:text-domu-blue"
          >
            <Plus className="h-5 w-5" aria-hidden /> {stores.length || local.length ? 'Criar outra loja (por exemplo, uma só de beleza ou de casa)' : 'Criar minha primeira loja'}
          </Link>
        )}
      </div>
      {share && (
        <ShareKit name={share.name} url={`${APP_URL}/${share.slug}`} hasOwn={share.hasOwn} affiliate={share.affiliate} published={share.published} onClose={() => setShare(null)} />
      )}
    </>
  );
}

function StoreRow({ store, demo, onShare }: { store: StoreOverview; demo: boolean; onShare: () => void }) {
  const router = useRouter();
  const [copied, setCopied] = useState(false);
  const [published, setPublished] = useState(store.published);
  const [confirming, setConfirming] = useState(false);
  const [typed, setTyped] = useState('');
  const [message, setMessage] = useState<string | null>(null);
  const [pending, start] = useTransition();
  const url = `${APP_URL}/${store.slug}`;

  const copy = async () => {
    try {
      await navigator.clipboard.writeText(url);
      setCopied(true);
      setTimeout(() => setCopied(false), 1800);
    } catch {
      /* sem permissão de área de transferência: nada a fazer */
    }
  };

  const togglePublished = () =>
    start(async () => {
      const next = !published;
      const res = await setStorePublishedAction(store.slug, next);
      if (!res.ok) return setMessage(res.error);
      setPublished(next);
      setMessage(res.demo ? 'Demonstração: a mudança não é gravada.' : next ? 'Loja no ar.' : 'Loja fora do ar. Quem abrir o link vê um aviso.');
      if (!res.demo) router.refresh();
    });

  const remove = (e: React.FormEvent) => {
    e.preventDefault();
    start(async () => {
      const res = await deleteStoreAction(store.slug, typed);
      if (!res.ok) return setMessage(res.error);
      if (res.demo) {
        setConfirming(false);
        setMessage('Demonstração: a loja de exemplo não é excluída.');
        return;
      }
      router.refresh();
    });
  };

  return (
    <article className="panel grid overflow-hidden lg:grid-cols-[minmax(0,420px)_minmax(0,1fr)]">
      {/* Prévia da loja */}
      <div className="relative p-6 text-white" style={{ background: store.color }}>
        <div className="flex items-center justify-between">
          <span className={`rounded-md px-2 py-1 text-[11px] font-semibold ${published ? 'bg-white text-emerald-700' : 'bg-black/25 text-white'}`}>
            {published ? '● No ar' : 'Fora do ar'}
          </span>
          <span className="text-xs text-white/80">{store.productCount} produtos</span>
        </div>
        <p className="mt-6 font-display text-2xl font-extrabold tracking-tight">{store.name}</p>
        <p className="mt-1 line-clamp-2 text-sm text-white/85">{store.tagline}</p>
        <div className="mt-5 grid grid-cols-4 gap-2">
          {store.thumbs.map((p) => (
            <ProductThumb key={p.id} product={p} className="aspect-square !rounded-md ring-2 ring-white/20" sizes="90px" />
          ))}
        </div>
      </div>

      {/* Números e ações */}
      <div className="flex flex-col p-6">
        <dl className="grid grid-cols-3 gap-4">
          <Metric icon={Eye} label="Visitas · 7 dias" value={store.visits} />
          <Metric icon={MousePointerClick} label="Cliques" value={store.clicks} />
          <Metric icon={ShoppingBag} label="Vendas" value={store.sales} />
        </dl>

        {store.channels.length > 0 && (
          <div className="mt-5 flex flex-wrap items-center gap-2 text-xs text-slate-500">
            <span className="mr-1">Vende em</span>
            {store.channels.map((c) => (
              <ChannelIcon key={c} channel={c} size={22} className="!rounded" />
            ))}
          </div>
        )}

        <div className="mt-5 flex items-center gap-2 rounded-md bg-slate-50 p-1.5 pl-3 text-sm">
          <span className="truncate text-slate-600">{url.replace(/^https?:\/\//, '')}</span>
          <button
            type="button"
            onClick={copy}
            className="ml-auto inline-flex h-9 shrink-0 items-center gap-1.5 rounded-md bg-white px-3 text-xs font-semibold text-domu-navy shadow-sm transition hover:text-domu-blue active:scale-[.97]"
          >
            {copied ? <Check className="h-3.5 w-3.5 text-emerald-600" aria-hidden /> : <Copy className="h-3.5 w-3.5" aria-hidden />}
            {copied ? 'Copiado' : 'Copiar link'}
          </button>
        </div>

        <div className="mt-auto flex flex-wrap gap-2 pt-5">
          <Link href={`/painel/lojas/${store.slug}/editar?passo=produtos`} className="btn-dark">
            <Package className="h-4 w-4" aria-hidden /> Produtos
          </Link>
          <Link href={`/painel/lojas/${store.slug}/editar`} className="btn-ghost">
            <Palette className="h-4 w-4" aria-hidden /> Editar loja
          </Link>
          <button type="button" onClick={onShare} className="btn-ghost">
            <Send className="h-4 w-4" aria-hidden /> Divulgar
          </button>
          {published && (
            <Link href={`/${store.slug}`} target="_blank" className="btn-ghost">
              Abrir loja <ExternalLink className="h-4 w-4" aria-hidden />
            </Link>
          )}
          <button type="button" onClick={togglePublished} disabled={pending} className={published ? 'btn-ghost' : 'btn-primary'}>
            {published ? 'Tirar do ar' : 'Colocar no ar'}
          </button>
          {!demo && (
            <button
              type="button"
              onClick={() => setConfirming((v) => !v)}
              aria-expanded={confirming}
              aria-label={`Excluir a loja ${store.name}`}
              className="btn-ghost ml-auto px-3 text-slate-500 hover:text-red-600"
            >
              <Trash2 className="h-4 w-4" aria-hidden />
            </button>
          )}
        </div>
        {message && (
          <p className="mt-3 text-sm text-slate-600" role="status">
            {message}
          </p>
        )}
        {confirming && (
          <form onSubmit={remove} className="mt-4 rounded-lg border border-red-200 bg-red-50/40 p-4">
            <p className="text-sm font-semibold text-red-700">Excluir {store.name}</p>
            <p className="mt-1 text-[13px] leading-relaxed text-slate-600">
              A loja e os produtos dela saem do ar na hora e não voltam. As vendas lançadas continuam nos seus números. Para confirmar, digite <strong>{store.slug}</strong>.
            </p>
            <div className="mt-3 flex flex-col gap-2 sm:flex-row">
              <input
                value={typed}
                onChange={(e) => setTyped(e.target.value)}
                aria-label="Endereço da loja"
                autoComplete="off"
                className="h-10 flex-1 rounded-md bg-white px-3 text-sm outline-none ring-1 ring-slate-300 focus:ring-2 focus:ring-red-500"
              />
              <button type="submit" disabled={pending || typed.trim() !== store.slug} className="btn h-10 min-h-0 bg-red-600 px-4 text-white hover:bg-red-700 disabled:opacity-50">
                Excluir loja
              </button>
            </div>
          </form>
        )}
      </div>
    </article>
  );
}

function Metric({ icon: Icon, label, value }: { icon: typeof Eye; label: string; value: number }) {
  return (
    <div>
      <dt className="flex items-center gap-1.5 text-xs text-slate-500">
        <Icon className="h-3.5 w-3.5" aria-hidden /> {label}
      </dt>
      <dd className="mt-1 font-display text-2xl font-bold tracking-tight text-domu-navy tabular-nums">{value.toLocaleString('pt-BR')}</dd>
    </div>
  );
}
