'use client';

import { useEffect, useMemo, useRef, useState, useTransition } from 'react';
import Image from 'next/image';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { AlertCircle, ArrowLeft, ArrowRight, Camera, Check, CheckCircle2, Copy, ExternalLink, Eye, Link2, Loader2, MessageCircle, Package, Plus, Trash2, X } from 'lucide-react';
import StoreView, { markShowsFullName, StoreMark } from '@/components/store/StoreView';
import SharePreview from './SharePreview';
import { BusyStatus } from './BusyStatus';
import { prepareAndUpload } from '@/lib/store/image-client';
import StoreLookStep, { padHighlights, type Look } from './StoreLookStep';
import { aiStatusAction } from '@/lib/store/ai-actions';
import type { StoreBrief } from '@/lib/ai/store-ai';
import { DEFAULT_FONT, DEFAULT_HERO, type HeroStyle, type StoreFont } from '@/lib/store/look';
import { fontSet } from '@/components/store/fonts';
import { detectThemes, themeById } from '@/lib/store/themes';
import { ChannelIcon, ProductThumb } from '@/components/brand';
import { CHANNEL_LABELS, detectChannel } from '@/lib/channels';
import { brl, TRENDING, type Product } from '@/lib/demo';
import { checkSlugAction, createStoreAction, updateStoreAction } from '@/lib/store/actions';
import { resolveLinkAction, type LinkInfo } from '@/lib/links/actions';
import type { StoreInitial } from '@/lib/store/initial';
import {
  checkAbout,
  checkColor,
  checkDraftProduct,
  checkHeadline,
  checkHighlights,
  cleanHighlights,
  checkSlug,
  checkStoreName,
  checkTagline,
  checkWhatsapp,
  CATEGORY_MAX,
  MAX_PRODUCTS,
  NAME_MAX,
  PRODUCT_TITLE_MAX,
  parsePrice,
  slugify,
  STORE_COLORS,
  type DraftProduct,
  type StoreErrors,
} from '@/lib/store/rules';

const APP_HOST = (process.env.NEXT_PUBLIC_APP_URL || 'https://sales.domutech.digital').replace(/^https?:\/\//, '').replace(/\/$/, '');
const STEPS = ['Nome e endereço', 'Produtos', 'Visual e textos', 'Pedidos e publicar'];
/** Lojas criadas na demonstração ficam só neste navegador (a tela Minhas lojas lê daqui). */
export const DEMO_STORAGE_KEY = 'domu-lojas-demo';

const input =
  'h-11 w-full rounded-md bg-white px-3 text-[15px] text-domu-ink outline-none ring-1 ring-slate-300 transition placeholder:text-slate-400 focus:ring-2 focus:ring-domu-blue aria-[invalid=true]:ring-red-400';

type SlugState = { state: 'idle' | 'checking' | 'ok' | 'bad'; message?: string };
type Done = { slug: string; demo: boolean; published: boolean };

/** startStep e prefillLink: abrir direto nos produtos com um link já colado (vem da tela Produtos). */
/** saved: produtos salvos em "Meus produtos", fora das lojas. pickSaved: "1" põe todos na loja; um id, só aquele. */
export default function StoreWizard({
  demo,
  initial,
  startStep = 0,
  prefillLink = '',
  saved = [],
  pickSaved = '',
}: {
  demo: boolean;
  initial?: StoreInitial;
  startStep?: number;
  prefillLink?: string;
  saved?: DraftProduct[];
  pickSaved?: string;
}) {
  const editing = Boolean(initial);
  const ownSlug = initial?.slug;
  const [step, setStep] = useState(Math.min(Math.max(startStep, 0), STEPS.length - 1));
  const [name, setName] = useState(initial?.name ?? '');
  const [slug, setSlug] = useState(initial?.slug ?? '');
  const [slugEdited, setSlugEdited] = useState(editing);
  const [look, setLook] = useState<Look>({
    color: initial?.color ?? STORE_COLORS[0],
    heroImage: initial?.heroImage ?? '',
    headline: initial?.headline ?? '',
    tagline: initial?.tagline ?? '',
    about: initial?.about ?? '',
    highlights: padHighlights(initial?.highlights ?? []),
    hint: '',
    heroStyle: initial?.heroStyle ?? DEFAULT_HERO,
    font: initial?.font ?? DEFAULT_FONT,
  });
  const [aiStatus, setAiStatus] = useState({ ai: false, storage: false });
  const [showFull, setShowFull] = useState(false);
  const [products, setProducts] = useState<DraftProduct[]>(() => {
    const base = initial?.products ?? [];
    const picked = pickSaved === '1' ? saved : saved.filter((p) => p.dbId === pickSaved);
    return [...base, ...picked.filter((p) => !base.some((b) => b.dbId === p.dbId))].slice(0, MAX_PRODUCTS);
  });
  const [whatsapp, setWhatsapp] = useState(formatPhone(initial?.whatsapp ?? ''));
  // Ao trocar de passo, a tela volta para o começo do passo (no celular, a lista de produtos é longa).
  const topRef = useRef<HTMLOListElement>(null);
  const firstStep = useRef(true);
  useEffect(() => {
    if (firstStep.current) {
      firstStep.current = false;
      return;
    }
    topRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  }, [step]);
  const [errors, setErrors] = useState<StoreErrors>({});
  const [slugState, setSlugState] = useState<SlugState>({ state: 'idle' });
  const [done, setDone] = useState<Done | null>(null);
  // Estado próprio (não useTransition): a transição só terminava depois de o painel inteiro recarregar
  // por trás, e o botão ficava em "Salvando…" mesmo com a loja já salva.
  const [saving, setSaving] = useState(false);
  const { color, tagline, headline, about, heroImage, heroStyle, font } = look;
  const highlights = cleanHighlights(look.highlights);

  const setLookField = <K extends keyof Look>(key: K, value: Look[K]) => {
    setLook((l) => ({ ...l, [key]: value }));
    setErrors((e) => {
      const { [key as string]: _drop, ...rest } = e as Record<string, string>;
      return rest;
    });
  };

  // Categorias sugeridas: as do nicho da loja (pelo nome e produtos) mais as que a pessoa já usou.
  const catSuggestions = useMemo(() => {
    const theme = themeById(detectThemes({ name, hint: look.hint, products })[0]);
    const used = products.map((p) => p.category?.trim()).filter((c): c is string => Boolean(c));
    return [...new Set([...used, ...theme.subcats])];
  }, [name, look.hint, products]);

  useEffect(() => {
    aiStatusAction()
      .then(setAiStatus)
      .catch(() => {});
  }, []);

  // O que a IA recebe: nome, cor, o que a pessoa contou e os produtos escolhidos.
  const brief: StoreBrief = useMemo(
    () => ({
      name,
      hint: look.hint,
      color,
      products: products.map((p) => ({
        title: p.title,
        category: p.catalogId ? TRENDING.find((t) => t.id === p.catalogId)?.category : undefined,
        own: p.source === 'own',
        channel: p.channel,
      })),
    }),
    [name, look.hint, color, products],
  );

  // O endereço acompanha o nome até a pessoa mexer nele.
  useEffect(() => {
    if (!slugEdited) setSlug(slugify(name));
  }, [name, slugEdited]);

  // Confere se o endereço está livre, 400 ms depois da última tecla.
  useEffect(() => {
    const bad = checkSlug(slug);
    if (!slug || bad) {
      setSlugState(slug ? { state: 'bad', message: bad ?? undefined } : { state: 'idle' });
      return;
    }
    setSlugState({ state: 'checking' });
    let alive = true;
    const t = setTimeout(async () => {
      const r = await checkSlugAction(slug, ownSlug);
      if (alive) setSlugState({ state: r.ok ? 'ok' : 'bad', message: r.message });
    }, 400);
    return () => {
      alive = false;
      clearTimeout(t);
    };
  }, [slug, ownSlug]);

  const hasOwn = products.some((p) => p.source === 'own');

  const validateStep = (s: number): StoreErrors => {
    const e: StoreErrors = {};
    if (s === 0) {
      const n = checkStoreName(name);
      if (n) e.name = n;
      const sl = checkSlug(slug) ?? (slugState.state === 'bad' ? slugState.message : slugState.state === 'checking' ? 'Aguarde: conferindo o endereço.' : null);
      if (sl) e.slug = sl;
    }
    if (s === 2) {
      const t = checkTagline(tagline);
      if (t) e.tagline = t;
      const c = checkColor(color);
      if (c) e.color = c;
      const h = checkHeadline(headline);
      if (h) e.headline = h;
      const a = checkAbout(about);
      if (a) e.about = a;
      const hl = checkHighlights(highlights);
      if (hl) e.highlights = hl;
    }
    if (s === 3) {
      const w = checkWhatsapp(whatsapp, hasOwn);
      if (w) e.whatsapp = w;
    }
    return e;
  };

  const next = () => {
    const e = validateStep(step);
    setErrors(e);
    if (Object.keys(e).length === 0) setStep((s) => Math.min(s + 1, STEPS.length - 1));
  };

  const goTo = (s: number) => {
    // Pode voltar sempre; para avançar, as etapas anteriores precisam estar certas.
    for (let i = 0; i < s; i++) {
      const e = validateStep(i);
      if (Object.keys(e).length) {
        setErrors(e);
        setStep(i);
        return;
      }
    }
    setErrors({});
    setStep(s);
  };

  const submit = (publish: boolean) => {
    const e = { ...validateStep(0), ...validateStep(2), ...validateStep(3) };
    if (publish && products.length === 0) e.products = 'Para colocar no ar, adicione pelo menos 1 produto.';
    setErrors(e);
    if (Object.keys(e).length) return setStep(stepOf(e));
    if (saving) return;
    setSaving(true);
    void (async () => {
      const draft = { name, slug, tagline, color, whatsapp, products, publish, headline, about, highlights, heroImage, heroStyle, font };
      // Nunca fica preso: sem resposta em 90 s, libera o botão e avisa.
      let timer: ReturnType<typeof setTimeout> | undefined;
      const timeout = new Promise<null>((resolve) => {
        timer = setTimeout(() => resolve(null), 90_000);
      });
      let r: Awaited<ReturnType<typeof createStoreAction>> | null;
      try {
        r = await Promise.race([initial ? updateStoreAction(initial.slug, draft) : createStoreAction(draft), timeout]);
      } catch {
        r = { ok: false, errors: { form: 'A conexão caiu enquanto salvava. Confira a internet e tente de novo.' } };
      } finally {
        clearTimeout(timer);
        setSaving(false);
      }
      if (!r) {
        setErrors({ form: 'Salvar está demorando mais que o normal. Confira em Minhas lojas se as mudanças entraram e, se não, tente de novo.' });
        return;
      }
      if (!r.ok) {
        setErrors(r.errors);
        setStep(stepOf(r.errors));
        return;
      }
      if (r.demo) {
        const entry = {
          slug,
          name: name.trim(),
          tagline: tagline.trim(),
          color,
          whatsapp,
          published: publish,
          products,
          headline: headline.trim(),
          about: about.trim(),
          highlights,
          heroImage,
          heroStyle,
          font,
          createdAt: Date.now(),
        };
        const save = (item: typeof entry) => {
          const list: (typeof entry)[] = JSON.parse(localStorage.getItem(DEMO_STORAGE_KEY) || '[]');
          if (initial) {
            // Edição: troca a loja guardada (a loja de exemplo fixa não fica guardada).
            const i = list.findIndex((x) => x.slug === initial.slug);
            if (i < 0) return;
            list[i] = { ...item, createdAt: list[i].createdAt };
          } else list.unshift(item);
          localStorage.setItem(DEMO_STORAGE_KEY, JSON.stringify(list.slice(0, 10)));
        };
        try {
          save(entry);
        } catch {
          // Imagem criada na demonstração pode passar do limite do navegador: guarda sem ela.
          try {
            save({
              ...entry,
              heroImage: entry.heroImage.startsWith('data:') ? '' : entry.heroImage,
              products: entry.products.map((p) => (p.image?.startsWith('data:') ? { ...p, image: undefined } : p)),
            });
          } catch {
            /* navegador sem armazenamento: segue sem guardar */
          }
        }
      }
      setDone(r);
    })();
  };

  if (done) return <Success done={done} name={name} color={color} editing={editing} />;

  return (
    <div className="grid gap-6 xl:grid-cols-[minmax(0,1fr)_minmax(380px,0.8fr)]">
      <div className="min-w-0">
        <Link href="/painel/lojas" className="inline-flex min-h-[44px] items-center gap-1.5 text-sm font-medium text-slate-600 hover:text-domu-navy">
          <ArrowLeft className="h-4 w-4" aria-hidden /> Minhas lojas
        </Link>
        <h1 className="mt-1 font-display text-[1.65rem] font-extrabold tracking-tight text-domu-navy">{editing ? `Editar ${initial?.name}` : 'Criar loja'}</h1>
        <p className="mt-1 text-sm text-slate-500">{editing ? 'Mude o que quiser e salve. Os passos são os mesmos da criação.' : 'Quatro passos. Você pode mudar tudo depois.'}</p>

        {/* Etapas */}
        <ol ref={topRef} className="mt-6 grid scroll-mt-4 grid-cols-4 gap-2" aria-label="Etapas">
          {STEPS.map((label, i) => {
            const state = i < step ? 'done' : i === step ? 'now' : 'next';
            return (
              <li key={label}>
                <button type="button" onClick={() => goTo(i)} aria-current={state === 'now' ? 'step' : undefined} className="group w-full text-left">
                  <span className={`block h-1 rounded-sm transition ${state === 'next' ? 'bg-slate-200' : 'bg-domu-blue'}`} />
                  <span className={`mt-2 flex items-center gap-1.5 text-xs font-semibold ${state === 'next' ? 'text-slate-400' : 'text-domu-navy'}`}>
                    {state === 'done' && <Check className="h-3.5 w-3.5 text-domu-blue" aria-hidden />}
                    <span className="hidden sm:inline">{label}</span>
                    <span className="sm:hidden">{i + 1}</span>
                  </span>
                </button>
              </li>
            );
          })}
        </ol>

        <section className="panel mt-5 p-5 sm:p-7">
          {/* Atalho no topo dos passos longos: não precisa descer a página toda para continuar. */}
          {(step === 1 || step === 2) && (
            <div className="sticky top-14 z-20 -mx-5 -mt-5 md:top-0 mb-5 flex items-center justify-between gap-3 rounded-t-lg border-b border-slate-100 bg-white/95 px-5 py-3 backdrop-blur sm:-mx-7 sm:-mt-7 sm:px-7">
              <p className="text-[13px] text-slate-500">
                {step === 1 ? (
                  <>
                    <span className="font-semibold text-domu-navy">{products.length}</span>{' '}
                    <span className="hidden sm:inline">{products.length === 1 ? 'produto ' : 'produtos '}</span>
                    {products.length === 1 ? 'escolhido' : 'escolhidos'}
                  </>
                ) : (
                  'Visual e textos da loja'
                )}
              </p>
              <div className="flex gap-2">
                <button type="button" onClick={() => setStep((s) => s - 1)} className="btn h-9 min-h-0 px-3 text-[13px] text-slate-600 hover:bg-slate-100">
                  <ArrowLeft className="h-4 w-4" aria-hidden /> <span className="hidden sm:inline">Voltar</span>
                </button>
                {editing ? (
                  <button type="button" disabled={saving} onClick={() => submit(initial!.published)} className="btn-primary h-9 min-h-0 px-3.5 text-[13px] disabled:opacity-70">
                    {saving ? <Loader2 className="h-4 w-4 animate-spin" aria-hidden /> : <Check className="h-4 w-4" aria-hidden />} {saving ? 'Salvando…' : 'Salvar'}
                  </button>
                ) : (
                  <button type="button" onClick={next} className="btn-primary h-9 min-h-0 px-3.5 text-[13px]">
                    Continuar <ArrowRight className="h-4 w-4" aria-hidden />
                  </button>
                )}
              </div>
            </div>
          )}
          {step === 0 && (
            <div className="grid gap-5">
              <StepTitle n={1} title="Como sua loja vai se chamar?" hint="É o nome que aparece no topo da loja e no link que você divulga." />
              <Field id="store-name" label="Nome da loja" error={errors.name} count={`${name.length}/${NAME_MAX}`}>
                <input
                  id="store-name"
                  value={name}
                  maxLength={NAME_MAX}
                  onChange={(e) => {
                    setName(e.target.value);
                    setErrors(({ name: _n, slug: _s, ...rest }) => rest);
                  }}
                  placeholder="Ex.: Achadinhos da Ana"
                  aria-invalid={Boolean(errors.name)}
                  aria-describedby={errors.name ? 'store-name-error' : undefined}
                  className={input}
                  autoFocus
                />
              </Field>
              <Field id="store-slug" label="Endereço da loja" error={errors.slug}>
                <div className="flex items-stretch overflow-hidden rounded-md ring-1 ring-slate-300 focus-within:ring-2 focus-within:ring-domu-blue">
                  <span className="hidden items-center bg-slate-50 px-3 text-sm text-slate-500 sm:flex">{APP_HOST}/</span>
                  <input
                    id="store-slug"
                    value={slug}
                    onChange={(e) => {
                      setSlugEdited(true);
                      setErrors(({ slug: _s, ...rest }) => rest);
                      setSlug(slugify(e.target.value.replace(/\s/g, '-')) + (e.target.value.endsWith('-') ? '-' : ''));
                    }}
                    onBlur={() => setSlug((s) => s.replace(/-+$/, ''))}
                    aria-invalid={Boolean(errors.slug)}
                    aria-describedby="store-slug-status"
                    className="h-11 min-w-0 flex-1 bg-white px-3 text-[15px] text-domu-ink outline-none"
                  />
                  <span className="flex w-10 items-center justify-center" aria-hidden>
                    {slugState.state === 'checking' && <Loader2 className="h-4 w-4 animate-spin text-slate-400" />}
                    {slugState.state === 'ok' && <Check className="h-4 w-4 text-emerald-600" />}
                    {slugState.state === 'bad' && <X className="h-4 w-4 text-red-500" />}
                  </span>
                </div>
                <p
                  id="store-slug-status"
                  className={`text-[13px] ${slugState.state === 'ok' ? 'text-emerald-700' : slugState.state === 'bad' ? 'text-red-600' : 'text-slate-500'}`}
                  aria-live="polite"
                >
                  {slugState.state === 'checking' ? 'Conferindo…' : (slugState.message ?? 'Só letras minúsculas, números e hífen. Ex.: achadinhos-da-ana')}
                </p>
                {initial && slug !== initial.slug && (
                  <p className="rounded-md bg-amber-50 px-3 py-2 text-[13px] text-amber-800">
                    Atenção: mudar o endereço faz parar de funcionar o link que você já divulgou ({APP_HOST}/{initial.slug}).
                  </p>
                )}
              </Field>
            </div>
          )}

          {step === 1 && (
            <ProductsStep
              demo={demo}
              products={products}
              setProducts={setProducts}
              error={errors.products}
              suggestions={catSuggestions}
              storage={aiStatus.storage}
              prefillLink={prefillLink}
              saved={saved}
            />
          )}

          {step === 2 && <StoreLookStep look={look} set={setLookField} brief={brief} status={aiStatus} errors={errors} />}

          {step === 3 && (
            <div className="grid gap-6">
              <StepTitle n={4} title="Pedidos e publicação" hint="Os produtos das lojas parceiras vão direto para a Shopee, o Mercado Livre etc. Os seus chegam pelo WhatsApp." />
              <Field id="store-wa" label={hasOwn ? 'WhatsApp dos pedidos' : 'WhatsApp dos pedidos (opcional)'} error={errors.whatsapp}>
                <div className="relative">
                  <MessageCircle className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[#25D366]" aria-hidden />
                  <input
                    id="store-wa"
                    value={whatsapp}
                    onChange={(e) => {
                      setWhatsapp(formatPhone(e.target.value));
                      setErrors(({ whatsapp: _w, ...rest }) => rest);
                    }}
                    inputMode="tel"
                    autoComplete="tel"
                    placeholder="(11) 98765-4321"
                    maxLength={16}
                    aria-invalid={Boolean(errors.whatsapp)}
                    aria-describedby={errors.whatsapp ? 'store-wa-error' : 'store-wa-hint'}
                    className={`${input} pl-9`}
                  />
                </div>
                {!errors.whatsapp && (
                  <p id="store-wa-hint" className="text-[13px] text-slate-500">
                    {hasOwn ? 'Você tem produtos seus na loja: o botão "Pedir no WhatsApp" manda a mensagem para este número.' : 'Só é obrigatório se você vender produtos seus.'}
                  </p>
                )}
              </Field>

              <SharePreview
                store={{
                  slug,
                  name: name.trim(),
                  tagline: tagline.trim(),
                  color,
                  productIds: [],
                  published: true,
                  headline: headline.trim() || undefined,
                  about: about.trim() || undefined,
                }}
                products={products.map(toPreviewProduct)}
              />

              <div className="rounded-lg bg-slate-50 p-4 text-sm">
                <p className="font-semibold text-domu-navy">Resumo</p>
                <dl className="mt-3 grid gap-2 text-slate-600 sm:grid-cols-2">
                  <Summary label="Nome" value={name || '—'} />
                  <Summary label="Endereço" value={`${APP_HOST}/${slug}`} />
                  <Summary label="Produtos" value={`${products.length} (${products.filter((p) => p.source === 'own').length} seus)`} />
                  <Summary label="Cor" value={<span className="inline-block h-4 w-8 rounded-sm align-middle" style={{ background: color }} />} />
                  <Summary label="Imagem de fundo" value={heroImage ? 'Sim' : 'Sem imagem'} />
                  <Summary label="Frase do topo" value={headline.trim() || '—'} />
                </dl>
              </div>
              {errors.products && (
                <p className="text-sm text-red-600" role="alert">
                  {errors.products}
                </p>
              )}
            </div>
          )}

          {errors.form && (
            <p role="alert" className="mt-5 rounded-md bg-red-50 px-3.5 py-2.5 text-sm text-red-700">
              {errors.form}
            </p>
          )}

          {/* Navegação */}
          <div className="mt-8 flex flex-wrap items-center justify-between gap-3 border-t border-slate-100 pt-5">
            {step > 0 ? (
              <button type="button" onClick={() => setStep((s) => s - 1)} className="btn h-11 min-h-0 px-4 text-slate-600 hover:bg-slate-100">
                <ArrowLeft className="h-4 w-4" aria-hidden /> Voltar
              </button>
            ) : (
              <span />
            )}
            {step < STEPS.length - 1 ? (
              <div className="flex flex-wrap gap-2">
                {/* Loja que já existe: salva daqui mesmo, sem passar pelos outros passos. */}
                {editing && (
                  <button
                    type="button"
                    disabled={saving}
                    onClick={() => submit(initial!.published)}
                    className="btn h-11 min-h-0 bg-slate-100 text-domu-navy hover:bg-slate-200 disabled:opacity-60"
                  >
                    {saving ? <Loader2 className="h-4 w-4 animate-spin" aria-hidden /> : <Check className="h-4 w-4" aria-hidden />}
                    {saving ? 'Salvando…' : initial!.published ? 'Salvar (continua no ar)' : 'Salvar'}
                  </button>
                )}
                <button type="button" onClick={next} className="btn-primary h-11 min-h-0">
                  Continuar <ArrowRight className="h-4 w-4" aria-hidden />
                </button>
              </div>
            ) : (
              <div className="flex flex-wrap gap-2">
                <button
                  type="button"
                  disabled={saving}
                  onClick={() => submit(false)}
                  className="btn h-11 min-h-0 bg-slate-100 text-domu-navy hover:bg-slate-200 disabled:opacity-60"
                >
                  {editing ? 'Salvar sem publicar' : 'Salvar rascunho'}
                </button>
                <button type="button" disabled={saving} onClick={() => submit(true)} className="btn-primary h-11 min-h-0 disabled:opacity-70">
                  {saving && <Loader2 className="h-4 w-4 animate-spin" aria-hidden />}
                  {saving ? (editing ? 'Salvando…' : 'Criando…') : editing ? 'Salvar e deixar no ar' : 'Colocar loja no ar'}
                </button>
              </div>
            )}
          </div>
          {saving && (
            <BusyStatus
              className="mt-4"
              expected={8}
              messages={
                editing
                  ? ['Salvando as mudanças…', 'Atualizando os produtos…', 'Atualizando a vitrine…', 'Deixando tudo pronto…']
                  : ['Criando a sua loja…', 'Salvando os produtos…', 'Montando a vitrine…', 'Preparando a página para o Google…', 'Deixando tudo pronto…']
              }
            />
          )}
        </section>
      </div>

      {/* Prévia ao vivo */}
      <aside className="min-w-0 xl:sticky xl:top-6 xl:self-start">
        <div className="mb-2 flex items-center justify-between gap-3">
          <p className="text-xs font-semibold uppercase tracking-[.14em] text-slate-400">Prévia</p>
          <button
            type="button"
            onClick={() => setShowFull(true)}
            className="inline-flex h-9 items-center gap-1.5 rounded-md px-2.5 text-xs font-semibold text-domu-blue hover:bg-domu-blue-soft"
          >
            <Eye className="h-3.5 w-3.5" aria-hidden /> Ver loja inteira
          </button>
        </div>
        <StorePreview name={name} slug={slug} tagline={tagline} color={color} products={products} heroImage={heroImage} headline={headline} heroStyle={heroStyle} font={font} />
      </aside>
      {showFull && (
        <FullPreview
          onClose={() => setShowFull(false)}
          slug={slug}
          store={{
            slug: slug || 'sua-loja',
            name: name.trim() || 'Nome da sua loja',
            tagline: tagline.trim(),
            color,
            productIds: [],
            published: false,
            whatsapp: undefined,
            headline: headline.trim() || undefined,
            about: about.trim() || undefined,
            highlights,
            heroImage: heroImage || undefined,
            heroStyle,
            font,
          }}
          products={products.map(toPreviewProduct)}
        />
      )}
    </div>
  );
}

const stepOf = (e: StoreErrors) => (e.name || e.slug ? 0 : e.products ? 1 : e.tagline || e.color || e.headline || e.about || e.highlights || e.heroImage ? 2 : 3);

const toPreviewProduct = (p: DraftProduct): Product => ({
  id: p.key,
  title: p.title,
  price: p.price,
  channel: p.channel,
  category: p.category?.trim() || (p.catalogId && TRENDING.find((t) => t.id === p.catalogId)?.category) || 'Outros',
  commissionPct: 0,
  image: p.image || '/produto-sem-foto.svg',
  tint: '#EEF0F3',
  clicks7d: 0,
  sales7d: 0,
  url: p.url || '#',
});

/** A loja inteira, do jeito que o cliente vai ver (sem links de verdade). */
function FullPreview({ store, products, slug, onClose }: { store: React.ComponentProps<typeof StoreView>['store']; products: Product[]; slug: string; onClose: () => void }) {
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && onClose();
    document.addEventListener('keydown', onKey);
    const prev = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => {
      document.removeEventListener('keydown', onKey);
      document.body.style.overflow = prev;
    };
  }, [onClose]);
  return (
    <div role="dialog" aria-modal="true" aria-label="Prévia da loja inteira" className="fixed inset-0 z-50 flex flex-col bg-domu-navy/70 p-2 backdrop-blur-sm sm:p-6">
      <div className="mx-auto flex w-full max-w-[1400px] items-center justify-between gap-3 rounded-t-lg bg-slate-100 px-3 py-2">
        <span className="truncate rounded bg-white px-2.5 py-1 text-xs text-slate-500">
          {APP_HOST}/{slug || 'sua-loja'}
        </span>
        <button type="button" onClick={onClose} autoFocus className="inline-flex h-9 items-center gap-1.5 rounded-md bg-domu-navy px-3 text-xs font-semibold text-white">
          <X className="h-3.5 w-3.5" aria-hidden /> Fechar prévia
        </button>
      </div>
      <div className="mx-auto w-full max-w-[1400px] flex-1 overflow-y-auto overscroll-contain rounded-b-lg bg-white">
        <StoreView preview store={store} products={products} />
      </div>
    </div>
  );
}

function StepTitle({ n, title, hint }: { n: number; title: string; hint: string }) {
  return (
    <div>
      <p className="text-xs font-semibold text-domu-blue">Passo {n} de 4</p>
      <h2 className="mt-1 font-display text-xl font-bold tracking-tight text-domu-navy">{title}</h2>
      <p className="mt-1 text-sm text-slate-500">{hint}</p>
    </div>
  );
}

function Field({ id, label, error, count, children }: { id: string; label: string; error?: string; count?: string; children: React.ReactNode }) {
  return (
    <div className="grid gap-1.5">
      <div className="flex items-baseline justify-between">
        <label htmlFor={id} className="text-sm font-medium text-slate-700">
          {label}
        </label>
        {count && <span className="text-xs tabular-nums text-slate-400">{count}</span>}
      </div>
      {children}
      {error && (
        <p id={`${id}-error`} className="text-[13px] text-red-600">
          {error}
        </p>
      )}
    </div>
  );
}

function Summary({ label, value }: { label: string; value: React.ReactNode }) {
  return (
    <div className="flex justify-between gap-3 sm:block">
      <dt className="text-xs text-slate-400">{label}</dt>
      <dd className="truncate font-medium text-slate-700">{value}</dd>
    </div>
  );
}

/* ---------- Produtos ---------- */

function ProductsStep({
  demo,
  products,
  setProducts,
  error,
  suggestions,
  storage,
  prefillLink = '',
  saved = [],
}: {
  demo: boolean;
  saved?: DraftProduct[];
  products: DraftProduct[];
  setProducts: React.Dispatch<React.SetStateAction<DraftProduct[]>>;
  error?: string;
  suggestions: string[];
  storage: boolean;
  prefillLink?: string;
}) {
  const [photoError, setPhotoError] = useState<string | null>(null);
  const setImage = (key: string, image: string) => setProducts((l) => l.map((x) => (x.key === key ? { ...x, image } : x)));
  const setCategory = (key: string, category: string) => setProducts((l) => l.map((x) => (x.key === key ? { ...x, category } : x)));
  const usedCats = new Set(products.map((p) => p.category?.trim()).filter(Boolean));
  const [tab, setTab] = useState<'salvos' | 'alta' | 'link' | 'bulk' | 'own'>(prefillLink ? 'link' : saved.length ? 'salvos' : !demo ? 'link' : 'alta');
  const inStore = new Set(products.map((p) => p.dbId).filter(Boolean));
  const toggleSaved = (p: DraftProduct) => setProducts((list) => (inStore.has(p.dbId) ? list.filter((x) => x.dbId !== p.dbId) : full ? list : [...list, p]));
  // Link que veio da aba "Vários links" para completar à mão (nome ou preço faltando).
  const [linkSeed, setLinkSeed] = useState(prefillLink);
  const full = products.length >= MAX_PRODUCTS;
  const picked = new Set(products.map((p) => p.catalogId).filter(Boolean));

  const toggleCatalog = (id: string) => {
    const p = TRENDING.find((x) => x.id === id)!;
    setProducts((list) =>
      picked.has(id)
        ? list.filter((x) => x.catalogId !== id)
        : full
          ? list
          : [...list, { key: `c-${id}`, source: 'catalog', catalogId: id, channel: p.channel, title: p.title, price: p.price, image: p.image, category: p.category }],
    );
  };

  const tabs = [
    ...(saved.length ? [{ id: 'salvos' as const, label: `Meus produtos (${saved.length})` }] : []),
    ...(demo ? [{ id: 'alta' as const, label: 'Em alta' }] : []),
    { id: 'link' as const, label: 'Colar link' },
    { id: 'bulk' as const, label: 'Vários links' },
    { id: 'own' as const, label: 'Produto seu' },
  ];

  return (
    <div className="grid gap-5">
      <StepTitle n={2} title="Escolha os produtos" hint="Misture produtos das lojas parceiras (sem estoque) com os seus. Dá para adicionar mais depois." />

      <div role="tablist" aria-label="Como adicionar" className="inline-flex w-fit rounded-lg bg-slate-100 p-1">
        {tabs.map((t) => (
          <button
            key={t.id}
            type="button"
            role="tab"
            aria-selected={tab === t.id}
            onClick={() => setTab(t.id)}
            className={`h-9 rounded-md px-3.5 text-sm font-semibold transition ${tab === t.id ? 'bg-white text-domu-navy shadow-sm' : 'text-slate-600 hover:text-domu-navy'}`}
          >
            {t.label}
          </button>
        ))}
      </div>

      {tab === 'alta' && (
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 2xl:grid-cols-4">
          {TRENDING.map((p) => {
            const on = picked.has(p.id);
            return (
              <button
                key={p.id}
                type="button"
                onClick={() => toggleCatalog(p.id)}
                aria-pressed={on}
                className={`group relative flex flex-col rounded-lg p-2 text-left transition ${on ? 'bg-domu-blue-soft ring-2 ring-domu-blue' : 'bg-slate-50 hover:bg-slate-100'}`}
              >
                <ProductThumb product={p} className="aspect-square !rounded-md" sizes="160px" />
                <span className={`absolute right-3 top-3 flex h-6 w-6 items-center justify-center rounded-md ${on ? 'bg-domu-blue text-white' : 'bg-white/90 text-slate-400'}`}>
                  {on ? <Check className="h-4 w-4" aria-hidden /> : <Plus className="h-4 w-4" aria-hidden />}
                </span>
                <span className="mt-2 line-clamp-2 min-h-[2.4rem] text-[13px] font-medium leading-snug text-slate-800">{p.title}</span>
                <span className="mt-1 flex items-center justify-between text-xs">
                  <span className="font-semibold text-domu-navy">{brl(p.price)}</span>
                  <ChannelIcon channel={p.channel} size={16} className="!rounded" />
                </span>
              </button>
            );
          })}
        </div>
      )}

      {tab === 'salvos' && (
        <div className="grid gap-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <p className="text-[13px] text-slate-500">Os que você salvou em Produtos (Em alta e Produtos para afiliar). Toque para pôr ou tirar da loja.</p>
            {saved.some((p) => !inStore.has(p.dbId)) && !full && (
              <button
                type="button"
                onClick={() => setProducts((l) => [...l, ...saved.filter((p) => !inStore.has(p.dbId))].slice(0, MAX_PRODUCTS))}
                className="btn-ghost h-9 min-h-0 text-[13px]"
              >
                <Plus className="h-4 w-4" aria-hidden /> Colocar todos
              </button>
            )}
          </div>
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 2xl:grid-cols-4">
            {saved.map((p) => {
              const on = inStore.has(p.dbId);
              return (
                <button
                  key={p.key}
                  type="button"
                  onClick={() => toggleSaved(p)}
                  aria-pressed={on}
                  className={`group relative flex flex-col rounded-lg p-2 text-left transition ${on ? 'bg-domu-blue-soft ring-2 ring-domu-blue' : 'bg-slate-50 hover:bg-slate-100'}`}
                >
                  <ProductTile p={p} className="aspect-square w-full" />
                  <span className={`absolute right-3 top-3 flex h-6 w-6 items-center justify-center rounded-md ${on ? 'bg-domu-blue text-white' : 'bg-white/90 text-slate-400'}`}>
                    {on ? <Check className="h-4 w-4" aria-hidden /> : <Plus className="h-4 w-4" aria-hidden />}
                  </span>
                  <span className="mt-2 line-clamp-2 min-h-[2.4rem] text-[13px] font-medium leading-snug text-slate-800">{p.title}</span>
                  <span className="mt-1 flex items-center justify-between text-xs">
                    <span className="font-semibold text-domu-navy">{brl(p.price)}</span>
                    <ChannelIcon channel={p.channel} size={16} className="!rounded" />
                  </span>
                </button>
              );
            })}
          </div>
        </div>
      )}

      {tab === 'link' && <LinkForm key={linkSeed} disabled={full} initialUrl={linkSeed} onAdd={(p) => setProducts((l) => [...l, p])} />}
      {tab === 'bulk' && (
        <BulkLinks
          existing={products}
          room={MAX_PRODUCTS - products.length}
          onAdd={(list) => setProducts((l) => [...l, ...list].slice(0, MAX_PRODUCTS))}
          onFix={(url) => {
            setLinkSeed(url);
            setTab('link');
          }}
        />
      )}
      {tab === 'own' && <OwnForm disabled={full} onAdd={(p) => setProducts((l) => [...l, p])} />}

      {error && (
        <p className="text-sm text-red-600" role="alert">
          {error}
        </p>
      )}

      {/* Lista escolhida */}
      <div>
        <p className="text-sm font-semibold text-domu-navy">
          Na sua loja{' '}
          <span className="font-normal text-slate-500">
            · {products.length} de até {MAX_PRODUCTS}
          </span>
        </p>
        {products.length > 0 && (
          <p className="mt-1 text-xs text-slate-500">
            {usedCats.size >= 2
              ? `Sua loja vai ter filtros por categoria (${[...usedCats].slice(0, 4).join(', ')}).`
              : 'Dê uma categoria aos produtos (ex.: ' +
                suggestions.slice(0, 3).join(', ') +
                '). Com 2 ou mais, a loja ganha filtros. Sem categoria, os filtros saem por faixa de preço.'}
          </p>
        )}
        <datalist id="cat-sugestoes">
          {suggestions.map((c) => (
            <option key={c} value={c} />
          ))}
        </datalist>
        {photoError && (
          <p className="mt-2 text-[13px] text-red-600" role="alert">
            {photoError}
          </p>
        )}
        {products.length === 0 ? (
          <p className="mt-2 rounded-md bg-slate-50 px-4 py-6 text-center text-sm text-slate-500">Nenhum produto ainda.</p>
        ) : (
          <ul className="mt-2 divide-y divide-slate-100 rounded-md bg-slate-50 px-3">
            {products.map((p) => (
              <li key={p.key} className="flex items-center gap-3 py-2.5">
                {p.source === 'catalog' ? (
                  <ProductTile p={p} size={40} />
                ) : (
                  <PhotoButton p={p} storage={storage} onDone={(url) => (setPhotoError(null), setImage(p.key, url))} onError={setPhotoError} />
                )}
                <ProductInfo p={p} onChange={(patch) => setProducts((l) => l.map((x) => (x.key === p.key ? { ...x, ...patch } : x)))} />
                <input
                  value={p.category ?? ''}
                  onChange={(e) => setCategory(p.key, e.target.value)}
                  list="cat-sugestoes"
                  maxLength={CATEGORY_MAX}
                  placeholder="Categoria"
                  aria-label={`Categoria de ${p.title}`}
                  className="h-9 w-28 shrink-0 rounded-md bg-white px-2.5 text-[13px] text-slate-700 outline-none ring-1 ring-slate-200 placeholder:text-slate-400 focus:ring-2 focus:ring-domu-blue sm:w-40"
                />
                <button
                  type="button"
                  onClick={() => setProducts((l) => l.filter((x) => x.key !== p.key))}
                  aria-label={`Tirar ${p.title}`}
                  className="flex h-9 w-9 items-center justify-center rounded-md text-slate-400 hover:bg-white hover:text-red-600"
                >
                  <Trash2 className="h-4 w-4" aria-hidden />
                </button>
              </li>
            ))}
          </ul>
        )}
      </div>
    </div>
  );
}

function LinkForm({ disabled, onAdd, initialUrl = '' }: { disabled: boolean; onAdd: (p: DraftProduct) => void; initialUrl?: string }) {
  const [url, setUrl] = useState(initialUrl);
  const [title, setTitle] = useState('');
  const [price, setPrice] = useState('');
  const [error, setError] = useState<string | null>(null);
  // Dados lidos do link (nome, preço, foto, link de afiliado da Shopee conectada).
  const [info, setInfo] = useState<LinkInfo | null>(null);
  const [note, setNote] = useState<string | null>(null);
  const [reading, startReading] = useTransition();
  const channel = url.trim() ? detectChannel(url) : null;

  // Quando o link fica completo, busca os dados sozinho (espera a pessoa parar de digitar).
  useEffect(() => {
    const raw = url.trim();
    setInfo(null);
    setNote(null);
    if (!raw || !detectChannel(raw) || !/^https?:\/\/[^/]+\.[^/]+/i.test(raw)) return;
    let alive = true;
    const t = setTimeout(() => {
      startReading(async () => {
        const r = await resolveLinkAction(raw);
        if (!alive) return;
        if (!r.ok) return setNote(r.error);
        setInfo(r.info);
        setNote(r.note ?? null);
        if (r.info.title) setTitle((cur) => cur || r.info.title!.slice(0, PRODUCT_TITLE_MAX));
        if (r.info.price !== undefined) setPrice((cur) => cur || r.info.price!.toFixed(2).replace('.', ','));
      });
    }, 500);
    return () => {
      alive = false;
      clearTimeout(t);
    };
  }, [url]);

  const add = (e: React.FormEvent) => {
    e.preventDefault();
    if (!channel) return setError('Cole o link completo do produto, começando com https://');
    const p: DraftProduct = {
      key: `l-${Date.now()}`,
      source: 'link',
      channel: info?.channel ?? channel,
      url: info?.url ?? url.trim(),
      title: title.trim(),
      price: parsePrice(price) ?? 0,
      image: info?.image,
      externalId: info?.externalId,
      oldPrice: info?.oldPrice,
      commissionPct: info?.commissionPct,
    };
    const bad = checkDraftProduct(p);
    if (bad) return setError(bad);
    onAdd(p);
    setUrl('');
    setTitle('');
    setPrice('');
    setInfo(null);
    setNote(null);
    setError(null);
  };

  return (
    <form onSubmit={add} className="grid gap-3" noValidate>
      <label className="grid gap-1.5 text-sm font-medium text-slate-700">
        Link do produto
        <div className="relative">
          <Link2 className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" aria-hidden />
          <input value={url} onChange={(e) => setUrl(e.target.value)} placeholder="https://shopee.com.br/..." inputMode="url" className={`${input} pl-9 pr-32`} />
          {channel && (
            <span className="absolute right-2 top-1/2 flex -translate-y-1/2 items-center gap-1.5 rounded bg-slate-50 px-2 py-1 text-xs font-medium text-slate-600">
              <ChannelIcon channel={channel} size={16} className="!rounded" /> {CHANNEL_LABELS[channel]}
            </span>
          )}
        </div>
      </label>

      {(reading || info?.image || note) && (
        <div className="flex items-center gap-3 rounded-md bg-slate-50 px-3 py-2.5" aria-live="polite">
          {info?.image ? (
            <Image src={info.image} alt="" width={44} height={44} unoptimized className="h-11 w-11 shrink-0 rounded-md bg-white object-cover" />
          ) : reading ? (
            <Loader2 className="h-4 w-4 shrink-0 animate-spin text-slate-400" aria-hidden />
          ) : null}
          <p className="text-[13px] leading-snug text-slate-600">
            {reading
              ? 'Buscando nome, preço e foto…'
              : (note ?? (info?.via === 'api' ? 'Dados da Shopee, com o seu link de afiliado. Confira e adicione.' : 'Dados lidos da página do produto. Confira e adicione.'))}
          </p>
        </div>
      )}

      <div className="grid gap-3 sm:grid-cols-[1fr_140px]">
        <label className="grid gap-1.5 text-sm font-medium text-slate-700">
          Nome do produto
          <input value={title} onChange={(e) => setTitle(e.target.value)} placeholder="Ex.: Fone sem fio over-ear" className={input} />
        </label>
        <label className="grid gap-1.5 text-sm font-medium text-slate-700">
          Preço (R$)
          <input value={price} onChange={(e) => setPrice(e.target.value)} inputMode="decimal" placeholder="0,00" className={input} />
        </label>
      </div>
      <p className="text-xs text-slate-500">
        Nome, preço e foto vêm sozinhos do link quando a loja permite. Dá para mudar o nome; a foto você troca tocando no quadradinho do produto.
      </p>
      {error && (
        <p className="text-[13px] text-red-600" role="alert">
          {error}
        </p>
      )}
      <button type="submit" disabled={disabled || reading} className="btn-dark h-11 min-h-0 w-fit disabled:opacity-50">
        <Plus className="h-4 w-4" aria-hidden /> Adicionar produto
      </button>
    </form>
  );
}

type BulkRow = { url: string; state: 'wait' | 'ok' | 'fix' | 'bad'; title?: string; price?: number; msg?: string };

/** Tira os links de um texto colado (um por linha, ou misturados com texto, como o "Texto sugerido" das lojas). */
function linksIn(text: string): string[] {
  const found = text.match(/https?:\/\/[^\s<>"']+/gi) ?? [];
  return [...new Set(found.map((u) => u.replace(/[).,;!?]+$/, '')))];
}

/**
 * Cola vários links de uma vez: busca nome, preço e foto de cada um (3 por vez) e já coloca na
 * loja os que vieram completos. Os que faltam nome ou preço ficam numa lista para completar.
 */
function BulkLinks({ existing, room, onAdd, onFix }: { existing: DraftProduct[]; room: number; onAdd: (p: DraftProduct[]) => void; onFix: (url: string) => void }) {
  const [text, setText] = useState('');
  const [rows, setRows] = useState<BulkRow[]>([]);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const urls = linksIn(text);

  const run = async () => {
    setError(null);
    const have = new Set(existing.map((p) => p.url).filter(Boolean));
    const fresh = urls.filter((u) => !have.has(u) && detectChannel(u));
    if (!fresh.length) return setError(urls.length ? 'Esses links já estão na loja.' : 'Cole pelo menos um link começando com https://');
    if (room <= 0) return setError(`A loja já tem o máximo de ${MAX_PRODUCTS} produtos.`);
    const todo = fresh.slice(0, room);
    setRows(todo.map((url) => ({ url, state: 'wait' })));
    setBusy(true);
    const set = (i: number, patch: Partial<BulkRow>) => setRows((r) => r.map((x, j) => (j === i ? { ...x, ...patch } : x)));

    let next = 0;
    const worker = async () => {
      while (next < todo.length) {
        const i = next++;
        const url = todo[i];
        try {
          const r = await resolveLinkAction(url);
          if (!r.ok) {
            set(i, { state: 'bad', msg: r.error });
            continue;
          }
          const p: DraftProduct = {
            key: `l-${Date.now()}-${i}`,
            source: 'link',
            channel: r.info.channel,
            url: r.info.url,
            title: (r.info.title ?? '').slice(0, PRODUCT_TITLE_MAX),
            price: r.info.price ?? 0,
            image: r.info.image,
            externalId: r.info.externalId,
            oldPrice: r.info.oldPrice,
            commissionPct: r.info.commissionPct,
          };
          if (checkDraftProduct(p)) {
            set(i, { state: 'fix', title: p.title || undefined, msg: !p.title ? 'Sem nome' : 'Sem preço' });
          } else {
            onAdd([p]);
            set(i, { state: 'ok', title: p.title, price: p.price });
          }
        } catch {
          set(i, { state: 'bad', msg: 'Não deu para ler agora.' });
        }
      }
    };
    await Promise.all([worker(), worker(), worker()]);
    setBusy(false);
    setText('');
  };

  const ok = rows.filter((r) => r.state === 'ok').length;
  const pending = rows.filter((r) => r.state === 'fix' || r.state === 'bad');

  return (
    <div className="grid gap-3">
      <label className="grid gap-1.5 text-sm font-medium text-slate-700">
        Links dos produtos
        <textarea
          value={text}
          onChange={(e) => setText(e.target.value)}
          rows={6}
          placeholder={'Cole um link por linha (ou um texto com vários links):\nhttps://link.amazon/...\nhttps://s.shopee.com.br/...\nhttps://meli.la/...'}
          className="min-h-[9rem] rounded-md border border-slate-200 bg-white px-3 py-2.5 font-mono text-[13px] leading-relaxed text-domu-ink outline-none transition focus:border-domu-blue focus:ring-2 focus:ring-domu-blue/20"
        />
      </label>
      <div className="flex flex-wrap items-center gap-3">
        <button type="button" onClick={run} disabled={busy || !urls.length} className="btn-dark h-11 min-h-0 w-fit disabled:opacity-50">
          {busy ? <Loader2 className="h-4 w-4 animate-spin" aria-hidden /> : <Plus className="h-4 w-4" aria-hidden />}
          {busy
            ? 'Buscando os produtos…'
            : urls.length
              ? `Adicionar ${Math.min(urls.length, Math.max(room, 0))} ${urls.length === 1 ? 'produto' : 'produtos'}`
              : 'Adicionar produtos'}
        </button>
        <p className="text-xs text-slate-500">Nome, preço e foto vêm sozinhos quando a loja permite. Cabem mais {Math.max(room, 0)} nesta loja.</p>
      </div>
      {error && (
        <p className="text-[13px] text-red-600" role="alert">
          {error}
        </p>
      )}

      {rows.length > 0 && (
        <div className="rounded-md bg-slate-50 px-3 py-2.5" aria-live="polite">
          <p className="text-[13px] font-semibold text-domu-navy">
            {busy ? `Buscando… ${rows.filter((r) => r.state !== 'wait').length} de ${rows.length}` : `${ok} ${ok === 1 ? 'produto entrou' : 'produtos entraram'} na loja`}
            {!busy && pending.length > 0 && <span className="font-normal text-slate-600"> · {pending.length} para completar</span>}
          </p>
          <ul className="mt-2 grid gap-1.5">
            {rows.map((r) => (
              <li key={r.url} className="flex items-center gap-2 text-[13px]">
                {r.state === 'wait' ? (
                  <Loader2 className="h-3.5 w-3.5 shrink-0 animate-spin text-slate-400" aria-hidden />
                ) : r.state === 'ok' ? (
                  <Check className="h-3.5 w-3.5 shrink-0 text-emerald-600" aria-hidden />
                ) : (
                  <AlertCircle className="h-3.5 w-3.5 shrink-0 text-amber-600" aria-hidden />
                )}
                <span className="min-w-0 flex-1 truncate text-slate-700">{r.title || r.url}</span>
                {r.state === 'ok' && r.price !== undefined && <span className="shrink-0 font-medium text-domu-navy">{brl(r.price)}</span>}
                {(r.state === 'fix' || r.state === 'bad') && (
                  <>
                    <span className="shrink-0 text-xs text-amber-700">{r.msg}</span>
                    {r.state === 'fix' && (
                      <button type="button" onClick={() => onFix(r.url)} className="shrink-0 text-xs font-semibold text-domu-blue hover:underline">
                        Completar
                      </button>
                    )}
                  </>
                )}
              </li>
            ))}
          </ul>
        </div>
      )}
    </div>
  );
}

function OwnForm({ disabled, onAdd }: { disabled: boolean; onAdd: (p: DraftProduct) => void }) {
  const [title, setTitle] = useState('');
  const [price, setPrice] = useState('');
  const [error, setError] = useState<string | null>(null);

  const add = (e: React.FormEvent) => {
    e.preventDefault();
    const p: DraftProduct = { key: `o-${Date.now()}`, source: 'own', channel: 'ESTOQUE_PROPRIO', title: title.trim(), price: parsePrice(price) ?? 0 };
    const bad = checkDraftProduct(p);
    if (bad) return setError(bad);
    onAdd(p);
    setTitle('');
    setPrice('');
    setError(null);
  };

  return (
    <form onSubmit={add} className="grid gap-3" noValidate>
      <p className="rounded-md bg-emerald-50 px-3.5 py-2.5 text-[13px] text-emerald-800">
        Produto que você tem em mãos. Na loja ele aparece com &quot;Pronta entrega&quot; e o botão &quot;Pedir no WhatsApp&quot;.
      </p>
      <div className="grid gap-3 sm:grid-cols-[1fr_140px]">
        <label className="grid gap-1.5 text-sm font-medium text-slate-700">
          Nome do produto
          <input value={title} onChange={(e) => setTitle(e.target.value)} placeholder="Ex.: Vaso de cerâmica com suculenta" className={input} />
        </label>
        <label className="grid gap-1.5 text-sm font-medium text-slate-700">
          Preço (R$)
          <input value={price} onChange={(e) => setPrice(e.target.value)} inputMode="decimal" placeholder="0,00" className={input} />
        </label>
      </div>
      <p className="text-xs text-slate-500">Depois de adicionar, toque no quadradinho ao lado do produto para colocar a foto.</p>
      {error && (
        <p className="text-[13px] text-red-600" role="alert">
          {error}
        </p>
      )}
      <button type="submit" disabled={disabled} className="btn-dark h-11 min-h-0 w-fit disabled:opacity-50">
        <Plus className="h-4 w-4" aria-hidden /> Adicionar produto seu
      </button>
    </form>
  );
}

/**
 * Nome e preço do produto, editáveis na própria lista (vale também para produtos das lojas
 * parceiras: o nome da vitrine é da pessoa). Valor inválido volta ao anterior.
 */
function ProductInfo({ p, onChange }: { p: DraftProduct; onChange: (patch: Partial<DraftProduct>) => void }) {
  const [title, setTitle] = useState(p.title);
  const [price, setPrice] = useState(brl(p.price).replace(/^R\$\s?/, ''));
  const field = 'w-full rounded px-1.5 -mx-1.5 outline-none ring-0 transition hover:bg-white focus:bg-white focus:ring-2 focus:ring-domu-blue';
  return (
    <div className="min-w-0 flex-1">
      <input
        value={title}
        maxLength={PRODUCT_TITLE_MAX}
        onChange={(e) => setTitle(e.target.value)}
        onBlur={() => (title.trim().length >= 3 ? onChange({ title: title.trim() }) : setTitle(p.title))}
        aria-label={`Nome do produto ${p.title}`}
        title="Clique para mudar o nome"
        className={`${field} h-7 truncate text-sm font-medium text-slate-800`}
      />
      <div className="flex items-center gap-1 text-xs text-slate-500">
        <span>R$</span>
        <input
          value={price}
          inputMode="decimal"
          onChange={(e) => setPrice(e.target.value)}
          onBlur={() => {
            const v = parsePrice(price);
            if (v === null) return setPrice(brl(p.price).replace(/^R\$\s?/, ''));
            onChange({ price: v });
            setPrice(brl(v).replace(/^R\$\s?/, ''));
          }}
          aria-label={`Preço de ${p.title}`}
          title="Clique para mudar o preço"
          className={`${field} !mx-0 h-6 w-20 tabular-nums`}
        />
        <span>· {p.source === 'own' ? 'Produto seu' : CHANNEL_LABELS[p.channel]}</span>
      </div>
    </div>
  );
}

/** Foto de um produto colado ou próprio: toca na miniatura para escolher a foto. */
function PhotoButton({ p, storage, onDone, onError }: { p: DraftProduct; storage: boolean; onDone: (url: string) => void; onError: (m: string) => void }) {
  const [busy, setBusy] = useState(false);
  const id = `foto-${p.key}`;
  const pick = async (file?: File) => {
    if (!file) return;
    setBusy(true);
    try {
      onDone(await prepareAndUpload(file, { maxWidth: 800, storage }));
    } catch (e) {
      onError(e instanceof Error ? e.message : 'Não deu para usar essa foto.');
    } finally {
      setBusy(false);
    }
  };
  return (
    <label htmlFor={id} title={p.image ? 'Trocar foto' : 'Colocar foto'} className="relative block shrink-0 cursor-pointer">
      <input
        id={id}
        type="file"
        accept="image/jpeg,image/png,image/webp"
        className="sr-only"
        onChange={(e) => {
          pick(e.target.files?.[0]);
          e.target.value = '';
        }}
      />
      {p.image ? (
        <ProductTile p={p} size={40} />
      ) : (
        <span className="flex h-10 w-10 items-center justify-center rounded-md border border-dashed border-slate-300 bg-white text-slate-400 transition hover:border-domu-blue hover:text-domu-blue">
          <Camera className="h-4 w-4" aria-hidden />
        </span>
      )}
      {busy && (
        <span className="absolute inset-0 flex items-center justify-center rounded-md bg-white/80">
          <Loader2 className="h-4 w-4 animate-spin text-domu-blue" aria-hidden />
        </span>
      )}
      <span className="sr-only">
        {p.image ? 'Trocar foto de ' : 'Colocar foto em '}
        {p.title}
      </span>
    </label>
  );
}

/** Foto do produto, ou um quadro com o ícone do canal quando ainda não tem foto. */
function ProductTile({ p, size, className = '' }: { p: DraftProduct; size?: number; className?: string }) {
  const style = size ? { width: size, height: size } : undefined;
  if (p.image) {
    // eslint-disable-next-line @next/next/no-img-element
    return <img src={p.image} alt="" style={style} className={`shrink-0 rounded-md object-cover ${className}`} />;
  }
  return (
    <span style={style} className={`flex shrink-0 items-center justify-center rounded-md bg-slate-200/70 ${className}`}>
      {p.source === 'own' ? (
        <Package className="h-1/3 w-1/3 text-slate-500" aria-hidden />
      ) : (
        <ChannelIcon channel={p.channel} size={size ? Math.round(size * 0.45) : 28} className="!rounded" />
      )}
    </span>
  );
}

/* ---------- Prévia ---------- */

export function StorePreview({
  name,
  slug,
  tagline,
  color,
  products,
  heroImage,
  headline,
  heroStyle,
  font,
}: {
  name: string;
  slug: string;
  tagline: string;
  color: string;
  products: DraftProduct[];
  heroImage?: string;
  headline?: string;
  heroStyle?: HeroStyle;
  font?: StoreFont;
}) {
  const fonts = fontSet(font);
  const light = heroStyle === 'dividido';
  const center = heroStyle === 'centro';
  const storeName = name.trim() || 'Nome da sua loja';
  const title = headline?.trim() || storeName;
  const words = title.split(' ');
  const last = words.length > 1 ? words.pop() : null;
  const shown = products.slice(0, 6);

  return (
    <div style={fonts.style} className={`${fonts.className} overflow-hidden rounded-lg bg-white shadow-[0_20px_50px_-24px_rgb(15_23_42/0.35)] ring-1 ring-slate-900/5`}>
      {/* Barra do navegador */}
      <div className="flex items-center gap-2 border-b border-slate-100 bg-slate-50 px-3 py-2">
        <span className="flex gap-1" aria-hidden>
          <span className="h-2.5 w-2.5 rounded-full bg-slate-300" />
          <span className="h-2.5 w-2.5 rounded-full bg-slate-300" />
          <span className="h-2.5 w-2.5 rounded-full bg-slate-300" />
        </span>
        <span className="ml-1 flex-1 truncate rounded bg-white px-2 py-1 text-[11px] text-slate-500">
          {APP_HOST}/{slug || 'sua-loja'}
        </span>
      </div>
      {light ? (
        <div className="grid grid-cols-[1.1fr_1fr] items-center gap-3 bg-white px-5 pb-5 pt-4 text-domu-navy">
          <div className="min-w-0">
            <div className="flex min-w-0 items-center gap-2">
              <StoreMark name={storeName} color={color} size="sm" />
              {!markShowsFullName(storeName) && <span className="truncate text-xs font-semibold">{storeName}</span>}
            </div>
            <p className="store-head mt-6 leading-[1.05]" style={{ fontSize: 'calc(1.35rem * var(--store-head-scale, 1))' }}>
              {words.join(' ')} {last && <span className="store-accent">{last}</span>}
            </p>
            <p className="mt-2 line-clamp-2 text-[12px] text-slate-500">{tagline.trim() || 'A frase da sua loja aparece aqui.'}</p>
          </div>
          {heroImage ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img src={heroImage} alt="" className="aspect-[4/5] w-full rounded-md object-cover" />
          ) : (
            <span className="aspect-[4/5] w-full rounded-md" style={{ background: `linear-gradient(135deg, ${color}, ${color}55)` }} />
          )}
        </div>
      ) : (
        <div
          className={`relative overflow-hidden px-5 pb-6 pt-4 text-white transition-colors duration-300 ${center ? 'text-center' : ''}`}
          style={{ background: heroImage ? '#0B0C10' : center ? `radial-gradient(80% 90% at 50% 0%, ${color}, #0B0C10)` : color }}
        >
          {heroImage && (
            <>
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={heroImage} alt="" className="absolute inset-0 h-full w-full object-cover" />
              <span className={`absolute inset-0 ${center ? 'bg-black/55' : 'bg-gradient-to-r from-black/75 via-black/45 to-black/10'}`} aria-hidden />
            </>
          )}
          <div className="relative flex min-w-0 items-center gap-2 text-left">
            <StoreMark name={storeName} color={heroImage || center ? color : 'rgb(255 255 255 / .2)'} size="sm" />
            {!markShowsFullName(storeName) && <span className="truncate text-xs font-semibold text-white/90">{storeName}</span>}
          </div>
          <p
            className={`store-head relative leading-[1.05] ${heroImage ? 'mt-10' : 'mt-6'} ${center ? 'mx-auto max-w-[90%]' : heroImage ? 'max-w-[80%]' : ''}`}
            style={{ fontSize: `calc(${heroImage ? '1.45rem' : '1.6rem'} * var(--store-head-scale, 1))` }}
          >
            {words.join(' ')} {last && <span className="store-accent">{last}</span>}
          </p>
          <p className={`relative mt-2 line-clamp-2 text-[13px] text-white/80 ${heroImage ? 'mb-4' : ''} ${center ? 'mx-auto max-w-[90%]' : heroImage ? 'max-w-[80%]' : ''}`}>
            {tagline.trim() || 'A frase da sua loja aparece aqui.'}
          </p>
        </div>
      )}
      <div className="grid grid-cols-3 gap-2.5 p-4">
        {shown.length === 0
          ? Array.from({ length: 6 }).map((_, i) => <span key={i} className="aspect-[4/5] rounded-md bg-slate-100" />)
          : shown.map((p) => (
              <div key={p.key} className="min-w-0">
                <ProductTile p={p} className="aspect-[4/5] w-full" />
                <p className="mt-1.5 truncate text-[11px] text-slate-700">{p.title}</p>
                <p className="text-[11px] font-bold text-domu-navy">{brl(p.price)}</p>
                <span className="mt-1.5 block rounded py-1 text-center text-[10px] font-semibold text-white" style={{ background: p.source === 'own' ? '#25D366' : color }}>
                  {p.source === 'own' ? 'Pedir no WhatsApp' : 'Ver oferta'}
                </span>
              </div>
            ))}
      </div>
      {products.length > 6 && <p className="pb-4 text-center text-xs text-slate-400">e mais {products.length - 6} produtos</p>}
    </div>
  );
}

/* ---------- Pronto ---------- */

function Success({ done, name, color, editing }: { done: Done; name: string; color: string; editing: boolean }) {
  const router = useRouter();
  const [copied, setCopied] = useState(false);
  const url = `https://${APP_HOST}/${done.slug}`;
  const copy = async () => {
    try {
      await navigator.clipboard.writeText(url);
      setCopied(true);
      setTimeout(() => setCopied(false), 1800);
    } catch {
      /* sem permissão */
    }
  };
  const goStores = () => {
    router.push('/painel/lojas');
    router.refresh();
  };
  return (
    <div className="mx-auto max-w-xl py-10 text-center">
      <span className="mx-auto flex h-14 w-14 items-center justify-center rounded-lg text-white" style={{ background: color }}>
        <CheckCircle2 className="h-7 w-7" aria-hidden />
      </span>
      <h1 className="mt-5 font-display text-3xl font-extrabold tracking-tight text-domu-navy">
        {editing ? (
          <>
            Alterações <span className="font-serif font-normal italic text-domu-blue">salvas.</span>
          </>
        ) : done.demo ? (
          <>
            {name.trim()} foi <span className="font-serif font-normal italic text-domu-blue">criada.</span>
          </>
        ) : done.published ? (
          <>
            {name.trim()} está <span className="font-serif font-normal italic text-domu-blue">no ar.</span>
          </>
        ) : (
          <>
            Rascunho <span className="font-serif font-normal italic text-domu-blue">salvo.</span>
          </>
        )}
      </h1>
      <p className="mt-2 text-slate-600">
        {editing
          ? done.published
            ? 'A loja já mostra as mudanças.'
            : 'A loja está salva, mas fora do ar.'
          : done.demo
            ? 'Tudo certo com o nome, o endereço e os produtos.'
            : done.published
              ? 'Copie o link e coloque na bio, no status e nos vídeos.'
              : 'Quando quiser, coloque a loja no ar em Minhas lojas.'}
      </p>
      <div className="mt-6 flex items-center gap-2 rounded-md bg-white p-1.5 pl-3 text-left text-sm shadow-[0_1px_2px_rgb(15_23_42/0.06)]">
        <span className="truncate text-slate-700">{url.replace(/^https:\/\//, '')}</span>
        <button type="button" onClick={copy} className="ml-auto inline-flex h-9 shrink-0 items-center gap-1.5 rounded-md bg-domu-navy px-3 text-xs font-semibold text-white">
          {copied ? <Check className="h-3.5 w-3.5" aria-hidden /> : <Copy className="h-3.5 w-3.5" aria-hidden />}
          {copied ? 'Copiado' : 'Copiar link'}
        </button>
      </div>
      {done.published && (
        <div className="mt-3 flex flex-wrap justify-center gap-2 text-sm">
          <a
            href={`https://wa.me/?text=${encodeURIComponent(`Conheça a ${name.trim()}: ${url}`)}`}
            target="_blank"
            rel="noopener"
            className="inline-flex min-h-[40px] items-center gap-1.5 rounded-md bg-[#25D366] px-3.5 font-semibold text-white transition hover:bg-[#1EBE5A]"
          >
            <MessageCircle className="h-4 w-4" aria-hidden /> Mandar no WhatsApp
          </a>
          <a
            href={`https://www.facebook.com/sharer/sharer.php?u=${encodeURIComponent(url)}`}
            target="_blank"
            rel="noopener"
            className="inline-flex min-h-[40px] items-center rounded-md bg-white px-3.5 font-semibold text-domu-navy ring-1 ring-slate-200 transition hover:ring-slate-300"
          >
            Facebook
          </a>
        </div>
      )}
      <div className="mt-6 flex flex-wrap justify-center gap-2">
        {done.published && !done.demo && (
          <Link href={`/${done.slug}`} target="_blank" className="btn-primary">
            Abrir loja <ExternalLink className="h-4 w-4" aria-hidden />
          </Link>
        )}
        <button type="button" onClick={goStores} className="btn-ghost">
          Ver minhas lojas
        </button>
      </div>
      {done.demo && (
        <p className="mt-8 border-t border-slate-200 pt-4 text-xs leading-relaxed text-slate-500">
          {editing ? 'Modo demonstração: as mudanças foram conferidas e guardadas só neste navegador.' : 'Modo demonstração: a loja foi conferida e guardada só neste navegador.'}{' '}
          Ela vai ao ar de verdade quando o banco estiver ligado.
        </p>
      )}
    </div>
  );
}

/** "11934430659" → "(11) 93443-0659" enquanto a pessoa digita (tira o 55 do começo, se vier). */
function formatPhone(v: string): string {
  let d = v.replace(/\D/g, '');
  if (d.length > 11 && d.startsWith('55')) d = d.slice(2);
  d = d.slice(0, 11);
  if (d.length <= 2) return d ? `(${d}` : '';
  if (d.length <= 6) return `(${d.slice(0, 2)}) ${d.slice(2)}`;
  if (d.length <= 10) return `(${d.slice(0, 2)}) ${d.slice(2, 6)}-${d.slice(6)}`;
  return `(${d.slice(0, 2)}) ${d.slice(2, 7)}-${d.slice(7)}`;
}
