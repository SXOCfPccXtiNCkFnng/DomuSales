'use client';

import { useEffect, useMemo, useState, useTransition } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { ArrowRight, Check, ExternalLink, Link2, Plus, Search, Trash2 } from 'lucide-react';
import { PageHeader } from '@/components/painel/ui';
import { ChannelBadge, ProductThumb } from '@/components/brand';
import { brl, isOwn, type Product } from '@/lib/demo';
import { CHANNEL_LABELS, detectChannel } from '@/lib/channels';
import type { PanelProduct } from '@/lib/painel/queries';
import type { CatalogResult } from '@/lib/shopee/offers';
import { slugify } from '@/lib/store/rules';
import type { SellerState } from '@/lib/seller/queries';
import { SellerConnectCard, SellerListings } from '@/components/painel/SellerPanel';
import { SELLER_PROVIDERS } from '@/lib/seller/providers';
import { ProductDetail } from '@/components/painel/ProductDetail';
import { moreOffersAction } from '@/lib/shopee/actions';
import { deleteSavedProductAction, saveProductAction } from '@/lib/store/actions';

type StoreRef = { slug: string; name: string };
type Origin = 'todos' | 'meus' | 'ml' | 'shopee';
type Tab = 'meus' | 'alta' | 'afiliar';

/** Ordem do Em alta, aplicada na tela sobre tudo o que já carregou (inclusive "Ver mais"). */
const ALTA_SORTS = [
  { id: 'vendidos', label: 'Mais vendidos' },
  { id: 'comissao', label: 'Maior comissão (%)' },
  { id: 'ganho', label: 'Maior ganho por venda' },
  { id: 'menor-preco', label: 'Menor preço' },
  { id: 'maior-preco', label: 'Maior preço' },
  { id: 'desconto', label: 'Maior desconto' },
  { id: 'relevancia', label: 'Mais relevantes' },
] as const;
type AltaSort = (typeof ALTA_SORTS)[number]['id'];
/** Ordens que a Shopee também entende: trocar para uma delas busca de novo, para o "Ver mais" seguir a mesma ordem. */
const SERVER_SORTS: AltaSort[] = ['vendidos', 'comissao', 'menor-preco', 'maior-preco', 'relevancia'];
const PRICE_RANGES = [
  { id: 'todos', label: 'Qualquer preço', min: 0, max: Infinity },
  { id: 'ate50', label: 'Até R$ 50', min: 0, max: 50 },
  { id: '50a100', label: 'R$ 50 a 100', min: 50, max: 100 },
  { id: '100a300', label: 'R$ 100 a 300', min: 100, max: 300 },
  { id: '300', label: 'Acima de R$ 300', min: 300, max: Infinity },
] as const;
const discountOf = (p: Product) => (p.oldPrice && p.oldPrice > p.price ? 1 - p.price / p.oldPrice : 0);
function sortAlta(list: Product[], sort: AltaSort): Product[] {
  const by: Partial<Record<AltaSort, (a: Product, b: Product) => number>> = {
    vendidos: (a, b) => b.sales7d - a.sales7d,
    comissao: (a, b) => b.commissionPct - a.commissionPct || b.sales7d - a.sales7d,
    ganho: (a, b) => b.price * b.commissionPct - a.price * a.commissionPct,
    'menor-preco': (a, b) => a.price - b.price,
    'maior-preco': (a, b) => b.price - a.price,
    desconto: (a, b) => discountOf(b) - discountOf(a),
  };
  const fn = by[sort];
  return fn ? [...list].sort(fn) : list;
}

const editHref = (slug: string, link?: string) => `/painel/lojas/${slug}/editar?passo=produtos${link ? `&link=${encodeURIComponent(link)}` : ''}`;

export default function ProductsView({
  products: serverProducts,
  stores,
  trending,
  trendingSource = 'none',
  trendingError,
  trendingAffiliate = true,
  search,
  initialTab,
  demo,
  sellers,
  initialOrigin,
  sellerNotice,
  aiDescribe = false,
  catalog = null,
}: {
  products: PanelProduct[];
  stores: StoreRef[];
  trending: Product[];
  trendingSource?: 'shopee' | 'demo' | 'none';
  trendingError?: string;
  /** false: ofertas com link comum (a conta Shopee ainda não foi conectada). */
  trendingAffiliate?: boolean;
  search?: { keyword: string; sort: string; sorts: { id: string; label: string }[]; suggestions?: string[] };
  initialTab?: Tab;
  /** "Produtos para afiliar": uma página da lista completa da Shopee (só quando a aba está aberta). */
  catalog?: CatalogResult | null;
  demo: boolean;
  /** Lojas de vendedor (ML e Shopee), com os anúncios trazidos pelo login oficial. */
  sellers: SellerState[];
  initialOrigin?: Origin;
  /** Resultado da volta do login (?ml=ok, ?shopee=cancelado...), por origem. */
  sellerNotice?: Partial<Record<'ml' | 'shopee', string>>;
  /** A IA escreve a descrição dos produtos na loja (GEMINI_API_KEY). */
  aiDescribe?: boolean;
}) {
  const router = useRouter();
  const [tab, setTab] = useState<Tab>(initialTab ?? (initialOrigin ? 'meus' : demo || trendingSource === 'shopee' ? 'alta' : 'meus'));
  const [origin, setOrigin] = useState<Origin>(initialOrigin ?? 'todos');
  // Trocar de página ou de aba pelo endereço (links da paginação, busca) leva a aba junto.
  useEffect(() => {
    if (initialTab) setTab(initialTab);
  }, [initialTab, catalog]);
  const seller = tab === 'meus' ? sellers.find((sl) => SELLER_PROVIDERS[sl.provider].origin === origin) : undefined;
  const offersTab = tab === 'alta' || tab === 'afiliar';
  const offerSource = tab === 'afiliar' ? (catalog?.source ?? 'none') : trendingSource;
  const offerAffiliate = tab === 'afiliar' ? (catalog?.affiliate ?? false) : trendingAffiliate;
  const offerError = tab === 'afiliar' ? catalog?.error : trendingError;
  const shopeeLive = offersTab && offerSource === 'shopee';
  const [category, setCategory] = useState('Todas');
  const [q, setQ] = useState('');
  const [link, setLink] = useState('');
  const [notice, setNotice] = useState<string | null>(null);
  const [choose, setChoose] = useState(false);
  // Salvos agora nesta tela: entram na lista sem recarregar a página (recarregar trocaria o Em alta).
  const [added, setAdded] = useState<PanelProduct[]>([]);
  const products = useMemo(() => [...added.filter((a) => !serverProducts.some((p) => p.id === a.id)), ...serverProducts], [added, serverProducts]);
  // Salvos que a pessoa tirou de "Meus produtos" nesta tela (somem antes do servidor responder).
  const [removed, setRemoved] = useState<Set<string>>(new Set());
  const mine = (origin === 'meus' ? products.filter((p) => !sellers.some((sl) => SELLER_PROVIDERS[sl.provider].channel === p.channel)) : products).filter(
    (p) => !removed.has(p.id),
  );
  // "Ver mais produtos": páginas seguintes da mesma busca (voltam ao início quando a busca muda).
  const [extra, setExtra] = useState<Product[]>([]);
  const [page, setPage] = useState(1);
  const [noMore, setNoMore] = useState(false);
  const [moreError, setMoreError] = useState<string | null>(null);
  const [loadingMore, startMore] = useTransition();
  const [detail, setDetail] = useState<Product | null>(null);
  useEffect(() => {
    setExtra([]);
    setPage(1);
    setNoMore(false);
    setMoreError(null);
  }, [trending]);
  const allTrending = useMemo(() => {
    const seen = new Set<string>();
    return [...trending, ...extra].filter((p) => (seen.has(p.id) ? false : (seen.add(p.id), true)));
  }, [trending, extra]);
  const loadMore = () =>
    startMore(async () => {
      setMoreError(null);
      const r = await moreOffersAction({ keyword: search?.keyword, sort: search?.sort, page: page + 1 });
      if (!r.ok) return setMoreError(r.error);
      if (!r.products.length) return setNoMore(true);
      setExtra((x) => [...x, ...r.products]);
      setPage((n) => n + 1);
      if (page + 1 >= 50) setNoMore(true);
    });
  // "Salvar em Meus produtos": junta vários produtos antes de criar a loja (ou de colocar numa loja).
  const [saving, setSaving] = useState<Record<string, 'saving' | 'ok' | string>>({});
  const [, startSave] = useTransition();
  const isSaved = (p: Product) =>
    saving[p.id] === 'ok' || products.some((m) => !removed.has(m.id) && ((p.externalId && m.externalId === p.externalId) || (p.url !== '#' && m.url === p.url)));
  const save = (p: Product) => {
    setSaving((x) => ({ ...x, [p.id]: 'saving' }));
    startSave(async () => {
      const r = await saveProductAction({
        key: p.id,
        source: 'link',
        channel: p.channel,
        title: p.title,
        price: p.price,
        url: p.url,
        image: p.image,
        category: p.category || undefined,
        externalId: p.externalId,
        oldPrice: p.oldPrice,
        commissionPct: p.commissionPct || undefined,
      });
      setSaving((x) => ({ ...x, [p.id]: r.ok ? 'ok' : r.error }));
      if (r.ok && !r.already) setAdded((x) => [{ ...p, id: r.id ?? `salvo-${p.id}`, clicks7d: 0, sales7d: 0, stores: [] }, ...x]);
    });
  };
  const saveState = (p: Product) => ({
    saved: isSaved(p),
    saving: saving[p.id] === 'saving',
    error: saving[p.id] && !['ok', 'saving'].includes(saving[p.id]) ? saving[p.id] : undefined,
  });
  const remove = (id: string) =>
    startSave(async () => {
      const r = await deleteSavedProductAction(id);
      if (r.ok) {
        setRemoved((x) => new Set(x).add(id));
      } else setNotice(r.error ?? 'Não deu para tirar agora.');
    });
  /** Salvos em "Meus produtos" que ainda não estão em nenhuma loja (nem vêm da loja de vendedor). */
  const looseCount = products.filter((p) => p.stores.length === 0 && !removed.has(p.id) && !sellers.some((sl) => SELLER_PROVIDERS[sl.provider].channel === p.channel)).length;

  const addFor = (p: Product) => {
    const link = p.url && p.url !== '#' ? p.url : undefined;
    return stores[0]
      ? { href: editHref(stores[0].slug, link), label: 'Colocar direto na loja' }
      : { href: link ? `/painel/lojas/nova?link=${encodeURIComponent(link)}` : '/painel/lojas/nova', label: 'Criar loja só com este' };
  };
  const [altaSort, setAltaSort] = useState<AltaSort>(() => (ALTA_SORTS.some((o) => o.id === search?.sort) ? (search!.sort as AltaSort) : 'vendidos'));
  const [priceRange, setPriceRange] = useState<(typeof PRICE_RANGES)[number]['id']>('todos');
  const [minPct, setMinPct] = useState(0);
  const changeSort = (v: AltaSort) => {
    setAltaSort(v);
    if (SERVER_SORTS.includes(v) && v !== search?.sort) {
      const q = new URLSearchParams({ aba: tab === 'afiliar' ? 'afiliar' : 'alta', ordem: v });
      if (search?.keyword) q.set('busca', search.keyword);
      router.push(`/painel/produtos?${q}`, { scroll: false });
    }
  };
  const offerList: Product[] = tab === 'afiliar' ? (catalog?.products ?? []) : allTrending;
  const source: Product[] = offersTab ? offerList : mine;
  const categories = useMemo(() => ['Todas', ...Array.from(new Set(source.map((p) => p.category).filter(Boolean)))], [source]);
  const term = slugify(q.trim());
  const range = PRICE_RANGES.find((r) => r.id === priceRange) ?? PRICE_RANGES[0];
  const filtered = source.filter(
    (p) =>
      (shopeeLive || category === 'Todas' || p.category === category) &&
      (shopeeLive || !term || slugify(p.title).includes(term)) &&
      (!offersTab || (p.price >= range.min && p.price <= range.max && p.commissionPct >= minPct)),
  );
  const list = offersTab ? sortAlta(filtered, altaSort) : filtered;
  const detected = link.trim() ? detectChannel(link) : null;

  const addLink = (e: React.FormEvent) => {
    e.preventDefault();
    if (!detected) return setNotice('Cole o link completo do produto, começando com https://');
    setNotice(null);
    // Sem loja: cria a primeira já com o link. Uma loja: vai direto. Mais de uma: escolhe.
    if (stores.length === 0) return router.push(`/painel/lojas/nova?link=${encodeURIComponent(link.trim())}`);
    if (stores.length === 1) return router.push(editHref(stores[0].slug, link.trim()));
    setChoose(true);
  };

  const tabs: { id: Tab; label: string }[] = [
    { id: 'meus', label: `Meus produtos${products.length - removed.size > 0 ? ` (${products.length - removed.size})` : ''}` },
    { id: 'alta', label: 'Em alta' },
    ...(demo ? [] : [{ id: 'afiliar' as const, label: 'Produtos para afiliar' }]),
  ];
  /** Endereço de uma página da aba "Produtos para afiliar" (mantém busca e ordem). */
  const catalogHref = (n: number) => {
    const q = new URLSearchParams({ aba: 'afiliar' });
    if (search?.keyword) q.set('busca', search.keyword);
    if (search?.sort) q.set('ordem', search.sort);
    if (n > 1) q.set('pagina', String(n));
    return `/painel/produtos?${q}`;
  };

  return (
    <>
      <PageHeader title="Produtos" subtitle="Cole o link de uma loja parceira ou cadastre um produto seu. Os números são dos últimos 7 dias." />

      <form onSubmit={addLink} className="panel flex flex-col gap-2 p-4 sm:flex-row sm:items-center">
        <label className="flex h-11 flex-1 items-center gap-2 rounded-md bg-slate-50 px-3 ring-1 ring-transparent focus-within:bg-white focus-within:ring-domu-blue">
          <Link2 className="h-4 w-4 shrink-0 text-slate-400" aria-hidden />
          <span className="sr-only">Link do produto</span>
          <input
            value={link}
            onChange={(e) => {
              setLink(e.target.value);
              setNotice(null);
              setChoose(false);
            }}
            placeholder="Cole o link do produto: Shopee, Mercado Livre, Amazon, TikTok Shop, Hotmart, Magalu ou qualquer outra loja"
            className="h-full w-full bg-transparent text-sm outline-none"
          />
          {detected && <ChannelBadge channel={detected} small />}
        </label>
        <button type="submit" className="btn-primary">
          <Plus className="h-4 w-4" aria-hidden /> Adicionar produto
        </button>
      </form>
      <p className="mt-2 text-xs text-slate-500">
        Procurando o que vender?{' '}
        <a
          href="https://www.amazon.com.br/gp/bestsellers"
          target="_blank"
          rel="noopener noreferrer"
          className="inline-flex items-center gap-1 font-semibold text-domu-blue hover:underline"
        >
          Ver os mais vendidos da Amazon <ExternalLink className="h-3 w-3" aria-hidden />
        </a>{' '}
        e copie o link dos produtos. A sua tag entra sozinha.
      </p>
      {notice && <p className="mt-2 text-sm text-red-600">{notice}</p>}
      {choose && detected && (
        <div className="panel mt-2 p-4">
          <p className="text-sm font-medium text-slate-700">
            Link {detected === 'OUTRO' ? 'de outra loja' : `da ${CHANNEL_LABELS[detected]}`} reconhecido. Em qual loja ele entra?
          </p>
          <div className="mt-3 flex flex-wrap gap-2">
            {stores.map((s) => (
              <Link key={s.slug} href={editHref(s.slug, link.trim())} className="btn-ghost h-10 min-h-0 text-sm">
                {s.name} <ArrowRight className="h-4 w-4" aria-hidden />
              </Link>
            ))}
          </div>
        </div>
      )}

      <div className="mt-6 flex flex-wrap items-center gap-2">
        {tabs.map((t) => (
          <button
            key={t.id}
            type="button"
            onClick={() => {
              // A lista completa vem do servidor, página a página: abrir a aba busca a primeira.
              if (t.id === 'afiliar' && !catalog) return router.push(catalogHref(1));
              setTab(t.id);
              setCategory('Todas');
            }}
            aria-pressed={tab === t.id}
            className={`btn h-10 min-h-0 ${tab === t.id ? 'bg-domu-navy text-white' : 'bg-white text-slate-700 shadow-[0_1px_2px_rgb(15_23_42/0.06)]'}`}
          >
            {t.label}
          </button>
        ))}
        {!shopeeLive && !seller && categories.length > 2 && <span className="mx-1 hidden h-6 w-px bg-slate-200 sm:block" />}
        {!shopeeLive &&
          !seller &&
          categories.length > 2 &&
          categories.map((c) => (
            <button
              key={c}
              type="button"
              onClick={() => setCategory(c)}
              aria-pressed={category === c}
              className={`rounded-md px-3 py-2 text-xs font-semibold transition ${category === c ? 'bg-domu-blue text-white' : 'text-slate-600 hover:bg-white'}`}
            >
              {c}
            </button>
          ))}
        {!shopeeLive && !seller && source.length > 8 && (
          <label className="ml-auto flex h-10 w-full items-center gap-2 rounded-md bg-white px-3 shadow-[0_1px_2px_rgb(15_23_42/0.06)] focus-within:ring-2 focus-within:ring-domu-blue sm:w-64">
            <Search className="h-4 w-4 text-slate-400" aria-hidden />
            <span className="sr-only">Buscar produto</span>
            <input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Buscar produto" className="h-full w-full bg-transparent text-sm outline-none" />
          </label>
        )}
      </div>

      {tab === 'meus' && (
        <div role="group" aria-label="De onde vem o produto" className="mt-3 flex flex-wrap items-center gap-1.5">
          {(
            [
              ['todos', 'Todos'],
              ['meus', 'Cadastrados por mim'],
              ...sellers.map((sl): [Origin, string] => [
                SELLER_PROVIDERS[sl.provider].origin,
                `Minha loja ${SELLER_PROVIDERS[sl.provider].short === 'ML' ? 'no ML' : SELLER_PROVIDERS[sl.provider].no}${sl.listings.length ? ` (${sl.listings.length.toLocaleString('pt-BR')})` : ''}`,
              ]),
            ] as [Origin, string][]
          ).map(([id, label]) => (
            <button
              key={id}
              type="button"
              aria-pressed={origin === id}
              onClick={() => {
                setOrigin(id);
                setCategory('Todas');
              }}
              className={`rounded-md px-3 py-1.5 text-xs font-semibold ring-1 transition ${origin === id ? 'bg-domu-navy text-white ring-domu-navy' : 'bg-white text-slate-600 ring-slate-200 hover:ring-slate-300'}`}
            >
              {label}
            </button>
          ))}
        </div>
      )}

      {shopeeLive && search && (
        <form action="/painel/produtos" className="panel mt-4 flex flex-col gap-2 p-3 sm:flex-row sm:items-center" role="search">
          <input type="hidden" name="aba" value={tab === 'afiliar' ? 'afiliar' : 'alta'} />
          <label className="flex h-10 flex-1 items-center gap-2 rounded-md bg-slate-50 px-3 ring-1 ring-transparent focus-within:bg-white focus-within:ring-domu-blue">
            <Search className="h-4 w-4 shrink-0 text-slate-400" aria-hidden />
            <span className="sr-only">Buscar na Shopee</span>
            <input
              name="busca"
              defaultValue={search.keyword}
              placeholder="Buscar na Shopee: fone, air fryer, maquiagem…"
              className="h-full w-full bg-transparent text-sm outline-none"
            />
          </label>
          <input type="hidden" name="ordem" value={SERVER_SORTS.includes(altaSort) ? altaSort : 'relevancia'} />
          <button type="submit" className="btn-dark h-10 min-h-0">
            Buscar
          </button>
        </form>
      )}

      {shopeeLive && (
        <div className="mt-3 flex flex-wrap items-center gap-2">
          <label className="flex items-center gap-2 text-xs font-semibold text-slate-500">
            Ordenar
            <select
              value={altaSort}
              onChange={(e) => changeSort(e.target.value as AltaSort)}
              className="h-9 rounded-md bg-white px-2.5 text-[13px] font-medium text-domu-ink ring-1 ring-slate-200"
            >
              {ALTA_SORTS.filter((o) => o.id !== 'relevancia' || search?.keyword).map((o) => (
                <option key={o.id} value={o.id}>
                  {o.label}
                </option>
              ))}
            </select>
          </label>
          <span className="mx-1 hidden h-6 w-px bg-slate-200 sm:block" />
          {PRICE_RANGES.map((r) => (
            <button
              key={r.id}
              type="button"
              aria-pressed={priceRange === r.id}
              onClick={() => setPriceRange(r.id)}
              className={`rounded-md px-3 py-1.5 text-xs font-semibold ring-1 transition ${priceRange === r.id ? 'bg-domu-navy text-white ring-domu-navy' : 'bg-white text-slate-600 ring-slate-200 hover:ring-slate-300'}`}
            >
              {r.label}
            </button>
          ))}
          <span className="mx-1 hidden h-6 w-px bg-slate-200 sm:block" />
          <label className="flex items-center gap-2 text-xs font-semibold text-slate-500">
            Comissão
            <select
              value={minPct}
              onChange={(e) => setMinPct(Number(e.target.value))}
              className="h-9 rounded-md bg-white px-2.5 text-[13px] font-medium text-domu-ink ring-1 ring-slate-200"
            >
              <option value={0}>Qualquer</option>
              <option value={5}>5% ou mais</option>
              <option value={10}>10% ou mais</option>
              <option value={15}>15% ou mais</option>
            </select>
          </label>
          <span className="ml-auto text-xs text-slate-400">
            {list.length < source.length
              ? `${list.length.toLocaleString('pt-BR')} de ${source.length.toLocaleString('pt-BR')} produtos`
              : `${source.length.toLocaleString('pt-BR')} produtos`}
          </span>
        </div>
      )}

      {shopeeLive && search?.suggestions && search.suggestions.length > 0 && (
        <nav aria-label="Buscas para a sua loja" className="mt-3 flex flex-wrap items-center gap-2">
          <span className="text-xs font-semibold text-slate-500">Para a sua loja:</span>
          {search.keyword && (
            <Link href="/painel/produtos?aba=alta" className="rounded-md bg-white px-3 py-1.5 text-xs font-medium text-slate-600 ring-1 ring-slate-200 hover:ring-slate-300">
              Mais vendidos
            </Link>
          )}
          {search.suggestions.map((s) => {
            const active = search.keyword.toLowerCase() === s;
            return (
              <Link
                key={s}
                href={`/painel/produtos?aba=alta&busca=${encodeURIComponent(s)}`}
                aria-current={active ? 'true' : undefined}
                className={`rounded-md px-3 py-1.5 text-xs font-medium capitalize ring-1 transition ${
                  active ? 'bg-domu-navy text-white ring-domu-navy' : 'bg-white text-slate-600 ring-slate-200 hover:ring-slate-300'
                }`}
              >
                {s}
              </Link>
            );
          })}
        </nav>
      )}

      {tab === 'meus' && !seller && looseCount > 0 && (
        <div className="panel mt-4 flex flex-wrap items-center justify-between gap-3 p-4">
          <p className="text-sm text-slate-600">
            <span className="font-semibold text-domu-navy">{looseCount === 1 ? '1 produto salvo' : `${looseCount.toLocaleString('pt-BR')} produtos salvos`} fora das lojas.</span>{' '}
            Na criação ou na edição da loja, eles aparecem em &quot;Meus produtos&quot; para você escolher.
          </p>
          <div className="flex flex-wrap gap-2">
            {stores.length === 0 ? (
              <Link href="/painel/lojas/nova?salvos=1" className="btn-dark h-10 min-h-0 text-sm">
                Criar loja com eles
              </Link>
            ) : (
              stores.map((st) => (
                <Link key={st.slug} href={`${editHref(st.slug)}&salvos=1`} className="btn-dark h-10 min-h-0 text-sm">
                  {stores.length === 1 ? 'Colocar na loja' : `Colocar em ${st.name}`}
                </Link>
              ))
            )}
          </div>
        </div>
      )}

      {seller ? (
        <>
          <SellerConnectCard key={seller.provider} state={seller} demo={demo} notice={sellerNotice?.[SELLER_PROVIDERS[seller.provider].origin]} />
          {seller.connected && seller.listings.length === 0 && (
            <p className="mt-4 text-sm text-slate-500">Nenhum anúncio ativo ou pausado ainda. Se você acabou de conectar, atualize em alguns segundos.</p>
          )}
          <SellerListings provider={seller.provider} listings={seller.listings} stores={stores} />
        </>
      ) : offersTab && offerSource === 'none' ? (
        <section className="panel mt-4 max-w-2xl p-6">
          <p className="font-display text-lg font-bold text-domu-navy">Conecte a Shopee para ver os produtos em alta</p>
          <p className="mt-1 text-sm leading-relaxed text-slate-500">
            Em Programas, ligue a Shopee e cole o AppID e a Senha da API da sua conta de afiliado. Os produtos entram com o seu link, e a comissão cai no seu painel da Shopee.
            Enquanto isso, você pode colar o link acima.
          </p>
          <div className="mt-4 flex flex-wrap gap-2">
            <Link href="/painel/programas" className="btn-dark inline-flex">
              Conectar Shopee
            </Link>
            <Link href="/guias/shopee" className="btn-ghost inline-flex">
              Como conectar (guia)
            </Link>
          </div>
        </section>
      ) : offersTab && offerSource === 'shopee' && offerList.length === 0 ? (
        <section className="panel mt-4 max-w-2xl p-6">
          <p className="font-display text-lg font-bold text-domu-navy">
            {trendingError
              ? 'A Shopee não respondeu agora'
              : search?.keyword
                ? 'Nada encontrado com essa busca'
                : trendingAffiliate
                  ? 'Shopee conectada, sem ofertas agora'
                  : 'Sem ofertas da Shopee agora'}
          </p>
          <p className="mt-1 text-sm leading-relaxed text-slate-500">
            {trendingError ? `${trendingError} ` : search?.keyword ? 'Tente outra palavra. ' : ''}Tente de novo em alguns minutos, ou cole um link acima.
          </p>
          <Link href="/painel/programas" className="btn-ghost mt-4 inline-flex">
            Ver conexão
          </Link>
        </section>
      ) : tab === 'meus' && mine.length === 0 ? (
        <section className="panel mt-4 max-w-2xl p-6">
          <p className="font-display text-lg font-bold text-domu-navy">Nenhum produto ainda</p>
          <p className="mt-1 text-sm leading-relaxed text-slate-500">Cole o link de afiliado acima ou cadastre um produto seu dentro da loja.</p>
          <Link href={stores.length ? editHref(stores[0].slug) : '/painel/lojas/nova'} className="btn-dark mt-4 inline-flex">
            {stores.length ? 'Cadastrar produto na loja' : 'Criar minha loja'}
          </Link>
        </section>
      ) : list.length === 0 ? (
        <p className="mt-6 text-sm text-slate-500">Nenhum produto com esse filtro.</p>
      ) : (
        <>
          {offersTab && offerSource === 'shopee' && offerAffiliate && (
            <p className="mt-4 text-sm text-slate-500">
              {search?.keyword ? <>Resultados para &quot;{search.keyword}&quot; na Shopee, </> : <>Ofertas da Shopee </>}com o{' '}
              <span className="font-semibold text-domu-navy">seu link de afiliado</span>. Nome, preço e foto vão juntos para a loja.
            </p>
          )}
          {offersTab && offerSource === 'shopee' && !offerAffiliate && (
            <div className="mt-4 flex flex-wrap items-center justify-between gap-3 rounded-lg bg-amber-50 px-4 py-3 text-sm text-amber-900">
              <p>
                Pode escolher à vontade: por enquanto os produtos vão com o link comum da Shopee, ainda sem comissão. Quando você conectar a sua conta, a Domu troca todos sozinha
                pelo seu link de afiliado.
              </p>
              <Link href="/guias/shopee" className="btn-ghost h-9 min-h-0 shrink-0 bg-white text-[13px]">
                Como conectar
              </Link>
            </div>
          )}
          <div className="mt-4 grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5 2xl:grid-cols-6">
            {list.map((p) => {
              const mine = 'stores' in p ? (p as PanelProduct).stores : [];
              const target = offersTab ? stores[0]?.slug : mine[0]?.slug;
              const altaLink = offersTab && p.url && p.url !== '#' ? p.url : undefined;
              return (
                <div key={p.id} className="group panel-link flex flex-col p-3">
                  {offersTab ? (
                    <button type="button" onClick={() => setDetail(p)} className="text-left" aria-label={`Ver detalhes: ${p.title}`}>
                      <ProductThumb product={p} className="aspect-square !rounded-md text-base" />
                      <span className="mt-3 block">
                        <ChannelBadge channel={p.channel} small />
                      </span>
                      <span className="mt-2 line-clamp-2 min-h-[2.5rem] text-sm font-medium leading-snug text-slate-800 group-hover:text-domu-blue">{p.title}</span>
                    </button>
                  ) : (
                    <>
                      <ProductThumb product={p} className="aspect-square !rounded-md text-base" />
                      <div className="mt-3">
                        <ChannelBadge channel={p.channel} small />
                      </div>
                      <p className="mt-2 line-clamp-2 min-h-[2.5rem] text-sm font-medium leading-snug text-slate-800">{p.title}</p>
                    </>
                  )}
                  <div className="mt-2 flex items-end justify-between">
                    <p className="font-display text-lg font-bold text-domu-navy">{brl(p.price)}</p>
                    <span className="text-[11px] font-semibold text-emerald-700">{isOwn(p) ? 'Estoque próprio' : p.commissionPct ? `${p.commissionPct}%` : ''}</span>
                  </div>
                  {tab === 'meus' ? (
                    <>
                      <p className="text-xs text-slate-500">
                        {p.sales7d} vendas · {p.clicks7d} cliques
                      </p>
                      {mine.length > 0 ? (
                        <p className="mt-0.5 truncate text-[11px] text-slate-400">Em {mine.map((s) => s.name).join(', ')}</p>
                      ) : (
                        <p className="mt-0.5 truncate text-[11px] font-semibold text-amber-700">Salvo, ainda fora das lojas</p>
                      )}
                    </>
                  ) : (
                    p.sales7d > 0 && <p className="text-xs text-slate-500">{p.sales7d.toLocaleString('pt-BR')} vendas na Shopee</p>
                  )}
                  {offersTab ? (
                    (() => {
                      const st = saveState(p);
                      return (
                        <>
                          <button
                            type="button"
                            onClick={() => save(p)}
                            disabled={st.saved || st.saving}
                            className={`mt-3 h-10 min-h-0 w-full text-xs disabled:cursor-default ${st.saved ? 'btn-ghost text-emerald-700' : 'btn-dark'}`}
                          >
                            {st.saved ? (
                              <>
                                <Check className="h-3.5 w-3.5" aria-hidden /> Salvo
                              </>
                            ) : st.saving ? (
                              'Salvando…'
                            ) : (
                              <>
                                <Plus className="h-3.5 w-3.5" aria-hidden /> Salvar em Meus produtos
                              </>
                            )}
                          </button>
                          {st.error && <p className="mt-1 text-[11px] leading-snug text-red-600">{st.error}</p>}
                          <Link href={addFor(p).href} className="mt-1.5 text-center text-[11px] font-semibold text-slate-500 hover:text-domu-blue">
                            {addFor(p).label}
                          </Link>
                        </>
                      );
                    })()
                  ) : mine.length === 0 && stores.length > 0 && !sellers.some((sl) => SELLER_PROVIDERS[sl.provider].channel === p.channel) ? (
                    <div className="mt-3 flex gap-1.5">
                      <Link href={`${editHref(stores[0].slug)}&salvos=${p.id}`} className="btn-dark h-10 min-h-0 flex-1 text-xs">
                        Colocar na loja
                      </Link>
                      <button
                        type="button"
                        onClick={() => remove(p.id)}
                        aria-label={`Tirar ${p.title} de Meus produtos`}
                        className="flex h-10 w-10 shrink-0 items-center justify-center rounded-md text-slate-400 ring-1 ring-slate-200 hover:text-red-600"
                      >
                        <Trash2 className="h-4 w-4" aria-hidden />
                      </button>
                    </div>
                  ) : target ? (
                    <Link href={editHref(target)} className="btn-dark mt-3 h-10 min-h-0 w-full text-xs">
                      Editar na loja
                    </Link>
                  ) : (
                    <div className="mt-3 flex gap-1.5">
                      <Link href={`/painel/lojas/nova?salvos=${p.id}`} className="btn-dark h-10 min-h-0 flex-1 text-xs">
                        Criar loja
                      </Link>
                      {!demo && !sellers.some((sl) => SELLER_PROVIDERS[sl.provider].channel === p.channel) && (
                        <button
                          type="button"
                          onClick={() => remove(p.id)}
                          aria-label={`Tirar ${p.title} de Meus produtos`}
                          className="flex h-10 w-10 shrink-0 items-center justify-center rounded-md text-slate-400 ring-1 ring-slate-200 hover:text-red-600"
                        >
                          <Trash2 className="h-4 w-4" aria-hidden />
                        </button>
                      )}
                    </div>
                  )}
                </div>
              );
            })}
          </div>
          {tab === 'alta' && trendingSource === 'shopee' && !noMore && (
            <div className="mt-6 flex flex-col items-center gap-2">
              <button type="button" onClick={loadMore} disabled={loadingMore} className="btn-ghost h-11 min-h-0 bg-white px-6 text-sm disabled:opacity-60">
                {loadingMore ? 'Carregando…' : 'Ver mais produtos'}
              </button>
              {moreError && <p className="text-[13px] text-red-600">{moreError}</p>}
            </div>
          )}
          {tab === 'alta' && noMore && (
            <p className="mt-6 text-center text-[13px] text-slate-500">
              Esses são todos os mais vendidos agora.{' '}
              <Link href={catalogHref(1)} className="font-semibold text-domu-blue hover:underline">
                Ver todos os produtos da Shopee
              </Link>
            </p>
          )}
        </>
      )}
      {tab === 'afiliar' && catalog && catalog.source === 'shopee' && (catalog.page > 1 || catalog.hasNext) && (
        <nav aria-label="Páginas" className="mt-8 flex flex-wrap items-center justify-center gap-1.5">
          {catalog.page > 1 && (
            <Link href={catalogHref(catalog.page - 1)} className="btn-ghost h-10 min-h-0 bg-white px-4 text-sm">
              Anterior
            </Link>
          )}
          {Array.from({ length: catalog.page + (catalog.hasNext ? 1 : 0) }, (_, i) => i + 1)
            .filter((n) => n === 1 || Math.abs(n - catalog.page) <= 2)
            .map((n, i, arr) => (
              <span key={n} className="flex items-center gap-1.5">
                {i > 0 && n - arr[i - 1] > 1 && <span className="px-1 text-slate-400">…</span>}
                <Link
                  href={catalogHref(n)}
                  aria-current={n === catalog.page ? 'page' : undefined}
                  className={`flex h-10 min-w-10 items-center justify-center rounded-md px-3 text-sm font-semibold ring-1 transition ${n === catalog.page ? 'bg-domu-navy text-white ring-domu-navy' : 'bg-white text-slate-700 ring-slate-200 hover:ring-slate-300'}`}
                >
                  {n}
                </Link>
              </span>
            ))}
          {catalog.hasNext && (
            <Link href={catalogHref(catalog.page + 1)} className="btn-dark h-10 min-h-0 px-4 text-sm">
              Próxima
            </Link>
          )}
        </nav>
      )}
      <ProductDetail
        product={detail}
        onClose={() => setDetail(null)}
        aiDescribe={aiDescribe}
        addHref={detail ? addFor(detail).href : '#'}
        addLabel={detail ? addFor(detail).label : ''}
        save={detail ? { onSave: () => save(detail), ...saveState(detail) } : undefined}
      />
      {tab === 'meus' &&
        origin === 'todos' &&
        sellers.map((sl) => (
          <SellerListings
            key={sl.provider}
            provider={sl.provider}
            listings={sl.listings.filter((l) => l.stores.length === 0)}
            stores={stores}
            title={`Da sua loja ${SELLER_PROVIDERS[sl.provider].no}, ainda fora das lojas`}
          />
        ))}
    </>
  );
}
