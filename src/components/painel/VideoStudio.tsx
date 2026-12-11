'use client';

import { useEffect, useMemo, useRef, useState, useTransition } from 'react';
import { useRouter } from 'next/navigation';
import { Camera, Check, Clapperboard, ClipboardPaste, Copy, Download, ImagePlus, Loader2, RotateCcw, Sparkles, Trash2 } from 'lucide-react';
import { BusyStatus } from '@/components/painel/BusyStatus';
import { PageHeader, PanelTitle, ProGate, Segmented } from '@/components/painel/ui';
import { deleteVideoAction, writeVideoScriptAction } from '@/lib/video/actions';
import { videoCredits } from '@/lib/plans';
import type { AiVideo, VideoState } from '@/lib/video/queries';
import {
  CAPTION_MAX,
  countWords,
  DIRECTION_MAX,
  isVideoDuration,
  isVideoScene,
  NOTES_MAX,
  PHOTO_MAX_BYTES,
  SCRIPT_MAX,
  VIDEO_DURATIONS,
  VIDEO_SCENES,
  VIDEO_STYLES,
  wordsFor,
  type VideoDuration,
  type VideoScene,
  type VideoStyle,
} from '@/lib/video/rules';

/** Etapas mostradas enquanto o vídeo é criado (a IA não informa o progresso: seguem o tempo). */
const VIDEO_STEPS = [
  'Preparando as fotos…',
  'Montando a cena com você e o produto…',
  'Dando movimento ao vídeo…',
  'Criando a sua voz e a fala…',
  'Acertando a boca com a fala…',
  'Finalizando o vídeo…',
];

export type VideoProduct = { id: string; title: string; image: string; channel: string };

const field =
  'w-full rounded-md bg-white px-3 text-[15px] text-domu-ink outline-none ring-1 ring-slate-300 transition placeholder:text-slate-400 focus:ring-2 focus:ring-domu-blue disabled:bg-slate-50';

/** Reduz a foto no navegador (lado maior até 1280 px, JPEG) antes de enviar. */
async function shrink(file: File): Promise<File> {
  if (!/^image\/(jpeg|png|webp)$/.test(file.type)) throw new Error('Use uma foto JPG, PNG ou WebP.');
  if (file.size > 20 * 1024 * 1024) throw new Error('Foto grande demais. Use uma de até 20 MB.');
  const bmp = await createImageBitmap(file);
  const scale = Math.min(1, 1280 / Math.max(bmp.width, bmp.height));
  const canvas = document.createElement('canvas');
  canvas.width = Math.round(bmp.width * scale);
  canvas.height = Math.round(bmp.height * scale);
  canvas.getContext('2d')!.drawImage(bmp, 0, 0, canvas.width, canvas.height);
  bmp.close();
  const blob = await new Promise<Blob>((ok, no) => canvas.toBlob((b) => (b ? ok(b) : no(new Error('Não deu para ler essa foto.'))), 'image/jpeg', 0.88));
  if (blob.size > PHOTO_MAX_BYTES) throw new Error('Mesmo reduzida, a foto ficou grande. Tente outra.');
  return new File([blob], 'foto.jpg', { type: 'image/jpeg' });
}

function PhotoPicker({ label, hint, file, onFile, icon: Icon }: { label: string; hint: string; file: File | null; onFile: (f: File | null) => void; icon: typeof Camera }) {
  const ref = useRef<HTMLInputElement>(null);
  const [error, setError] = useState<string | null>(null);
  const [pasteHint, setPasteHint] = useState(false);
  const box = useRef<HTMLDivElement>(null);
  const url = useMemo(() => (file ? URL.createObjectURL(file) : null), [file]);
  useEffect(() => () => (url ? URL.revokeObjectURL(url) : undefined), [url]);
  const take = async (f: Blob | File | null | undefined) => {
    if (!f) return setError('Não achei imagem copiada. Tire o print (ou copie a imagem) e tente de novo.');
    setError(null);
    setPasteHint(false);
    try {
      onFile(await shrink(f instanceof File ? f : new File([f], 'print.png', { type: f.type })));
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Não deu para ler essa imagem.');
    }
  };
  // "Colar print": lê a imagem copiada. Se o navegador não deixar, a pessoa aperta Ctrl+V no quadro.
  const paste = async () => {
    try {
      const items = await navigator.clipboard.read();
      for (const it of items) {
        const type = it.types.find((t) => /^image\/(png|jpeg|webp)$/.test(t));
        if (type) return take(await it.getType(type));
      }
      take(null);
    } catch {
      setPasteHint(true);
      box.current?.focus();
    }
  };
  return (
    <div
      ref={box}
      tabIndex={-1}
      onPaste={(e) => {
        const f = [...e.clipboardData.items].find((i) => i.kind === 'file' && i.type.startsWith('image/'))?.getAsFile();
        if (!f) return;
        e.preventDefault();
        take(f);
      }}
      className={`rounded-lg outline-none ${pasteHint ? 'ring-2 ring-domu-blue ring-offset-2' : ''}`}
    >
      <div className="flex gap-2">
        <button
          type="button"
          onClick={() => ref.current?.click()}
          className="flex w-full items-center gap-3 rounded-lg bg-slate-50 p-3 text-left ring-1 ring-slate-200 transition hover:ring-slate-300"
        >
          <span className="flex h-16 w-16 shrink-0 items-center justify-center overflow-hidden rounded-md bg-white ring-1 ring-slate-200">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            {url ? <img src={url} alt="" className="h-full w-full object-cover" /> : <Icon className="h-6 w-6 text-slate-400" aria-hidden />}
          </span>
          <span className="min-w-0">
            <span className="block text-sm font-semibold text-domu-navy">{file ? 'Trocar foto' : label}</span>
            <span className="mt-0.5 block text-xs leading-relaxed text-slate-500">{hint}</span>
          </span>
        </button>
        <button
          type="button"
          onClick={paste}
          title="Tire um print ou copie uma imagem e cole aqui (Ctrl+V)"
          className="flex w-24 shrink-0 flex-col items-center justify-center gap-1 rounded-lg bg-slate-50 px-2 text-center text-xs font-semibold text-domu-navy ring-1 ring-slate-200 transition hover:ring-slate-300"
        >
          <ClipboardPaste className="h-5 w-5 text-slate-500" aria-hidden />
          Colar print
        </button>
      </div>
      {pasteHint && <p className="mt-1.5 text-xs font-medium text-domu-blue">Agora aperte Ctrl+V (no celular, segure e toque em Colar).</p>}
      <input
        ref={ref}
        type="file"
        accept="image/jpeg,image/png,image/webp"
        className="sr-only"
        aria-label={label}
        onChange={async (e) => {
          const f = e.target.files?.[0];
          e.target.value = '';
          if (!f) return;
          setError(null);
          try {
            onFile(await shrink(f));
          } catch (err) {
            setError(err instanceof Error ? err.message : 'Não deu para ler essa foto.');
          }
        }}
      />
      {error && <p className="mt-1.5 text-xs text-red-600">{error}</p>}
    </div>
  );
}

function Step({ n, title, children }: { n: number; title: string; children: React.ReactNode }) {
  return (
    <div className="border-t border-slate-100 pt-5 first:border-0 first:pt-0">
      <p className="flex items-center gap-2 text-sm font-semibold text-domu-navy">
        <span className="flex h-6 w-6 items-center justify-center rounded-md bg-domu-navy text-xs text-white">{n}</span>
        {title}
      </p>
      <div className="mt-3">{children}</div>
    </div>
  );
}

function Creator({ state, products, demo, seed }: { state: VideoState; products: VideoProduct[]; demo: boolean; seed: AiVideo | null }) {
  const router = useRouter();
  const top = useRef<HTMLElement>(null);
  const consentRef = useRef<HTMLLabelElement>(null);
  const [scene, setScene] = useState<VideoScene>('auto');
  const [direction, setDirection] = useState('');
  const [consentError, setConsentError] = useState(false);
  const [productId, setProductId] = useState(products[0]?.id ?? '');
  const product = products.find((p) => p.id === productId);
  const [person, setPerson] = useState<File | null>(null);
  const [productFile, setProductFile] = useState<File | null>(null);
  const [consent, setConsent] = useState(false);
  const [style, setStyle] = useState<VideoStyle>('review');
  const [duration, setDuration] = useState<VideoDuration>(10);
  const [notes, setNotes] = useState('');
  const [script, setScript] = useState('');
  const [caption, setCaption] = useState('');
  const [msg, setMsg] = useState<{ ok: boolean; text: string } | null>(null);
  const [writing, startWrite] = useTransition();
  const [sending, setSending] = useState(false);
  const personUrl = useMemo(() => (person ? URL.createObjectURL(person) : null), [person]);
  useEffect(() => () => (personUrl ? URL.revokeObjectURL(personUrl) : undefined), [personUrl]);
  const productUrl = useMemo(() => (productFile ? URL.createObjectURL(productFile) : null), [productFile]);
  useEffect(() => () => (productUrl ? URL.revokeObjectURL(productUrl) : undefined), [productUrl]);
  const productImage = productUrl ?? product?.image ?? null;

  // "Refazer com ajustes": traz o vídeo escolhido para o formulário (a foto da pessoa não fica guardada).
  useEffect(() => {
    if (!seed) return;
    if (seed.productId && products.some((p) => p.id === seed.productId)) setProductId(seed.productId);
    setStyle(seed.style);
    if (isVideoDuration(seed.duration)) setDuration(seed.duration);
    setScript(seed.script);
    setCaption(seed.caption);
    setScene(isVideoScene(seed.scene) ? seed.scene : 'auto');
    setDirection(seed.direction);
    setMsg({
      ok: true,
      text: `Refazendo o vídeo. Escreva em "Detalhes da cena" o que precisa mudar (ex.: o produto fica na mão o tempo todo).${person ? '' : ' Envie a sua foto de novo: ela não fica guardada.'} Conta como mais um vídeo do mês.`,
    });
    top.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [seed]);

  const words = countWords(script);
  const maxWords = wordsFor(duration);
  const left = Math.max(0, state.limit - state.used);
  const busy = state.videos.some((v) => v.status === 'PROCESSING');
  const processing = state.videos.find((v) => v.status === 'PROCESSING');
  const processingSince = processing ? new Date(processing.createdAt).getTime() : undefined;

  const write = () =>
    startWrite(async () => {
      setMsg(null);
      const r = await writeVideoScriptAction({ productId, style, duration, notes });
      if (!r.ok) return setMsg({ ok: false, text: r.error });
      setScript(r.script);
      setCaption(r.caption);
      if (r.source === 'modelo') setMsg({ ok: true, text: 'Texto pronto de modelo. Ajuste do seu jeito.' });
    });

  async function create() {
    setMsg(null);
    if (!product) return setMsg({ ok: false, text: 'Escolha um produto.' });
    if (!person) return setMsg({ ok: false, text: 'Envie uma foto sua.' });
    if (!product.image && !productFile) return setMsg({ ok: false, text: 'Esse produto está sem foto. Envie uma foto dele.' });
    if (!consent) {
      setConsentError(true);
      consentRef.current?.scrollIntoView({ behavior: 'smooth', block: 'center' });
      return setMsg({ ok: false, text: 'Marque a confirmação sobre a foto (em vermelho, no passo 2).' });
    }
    if (style === 'custom' && direction.trim().length < 10) return setMsg({ ok: false, text: 'No "Do meu jeito", descreva a cena: onde você está e o que faz com o produto.' });
    if (!script.trim()) return setMsg({ ok: false, text: 'Escreva o que você vai falar (ou toque em "Escrever com IA").' });
    if (words > maxWords + 6) return setMsg({ ok: false, text: `Texto longo demais para ${duration} segundos. Use até ${maxWords} palavras.` });
    if (demo) return setMsg({ ok: false, text: 'Na demonstração o vídeo não é criado de verdade. Crie a sua conta no plano Essencial ou Pro para usar.' });
    const data = new FormData();
    data.append('productId', product.id);
    data.append('style', style);
    data.append('duration', String(duration));
    data.append('script', script);
    data.append('caption', caption);
    data.append('consent', '1');
    data.append('scene', scene);
    data.append('direction', direction.trim());
    data.append('person', person);
    if (productFile) data.append('product', productFile);
    setSending(true);
    try {
      const res = await fetch('/api/videos/gerar', { method: 'POST', body: data });
      const j = (await res.json().catch(() => null)) as { ok: boolean; error?: string } | null;
      if (!j?.ok) return setMsg({ ok: false, text: j?.error ?? 'Não deu para começar o vídeo. Tente de novo.' });
      setMsg({ ok: true, text: 'Vídeo sendo criado. Leva de 1 a 5 minutos: ele aparece em "Seus vídeos" quando ficar pronto.' });
      router.refresh();
    } catch {
      setMsg({ ok: false, text: 'Sem conexão. Tente de novo.' });
    } finally {
      setSending(false);
    }
  }

  if (!products.length) {
    return (
      <section className="panel p-6">
        <p className="font-display text-lg font-bold text-domu-navy">Primeiro coloque produtos na sua loja</p>
        <p className="mt-1 text-sm text-slate-500">O vídeo é sobre um produto que você vende. Cadastre um em Produtos e volte aqui.</p>
      </section>
    );
  }

  return (
    <div className="grid gap-4 xl:grid-cols-[minmax(0,1fr)_340px]">
      <section ref={top} className="panel scroll-mt-4 space-y-5 p-5 sm:p-6">
        <Step n={1} title="Qual produto vai aparecer?">
          <div className="flex items-center gap-3">
            <span className="h-14 w-14 shrink-0 overflow-hidden rounded-md bg-slate-50 ring-1 ring-slate-200">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              {product?.image ? <img src={product.image} alt="" className="h-full w-full object-contain" /> : null}
            </span>
            <select aria-label="Produto" value={productId} onChange={(e) => setProductId(e.target.value)} className={`${field} h-11`}>
              {products.map((p) => (
                <option key={p.id} value={p.id}>
                  {p.title.slice(0, 90)}
                </option>
              ))}
            </select>
          </div>
          <div className="mt-3">
            <PhotoPicker
              label={product?.image ? 'Usar outra foto do produto (opcional)' : 'Enviar foto do produto'}
              hint={
                product?.image ? 'A foto do anúncio já serve. Troque se tiver uma melhor, com o produto sozinho e fundo limpo.' : 'Produto sozinho, bem iluminado, fundo limpo.'
              }
              file={productFile}
              onFile={setProductFile}
              icon={ImagePlus}
            />
          </div>
        </Step>

        <Step n={2} title="Sua foto">
          <PhotoPicker
            label="Enviar uma foto sua"
            hint="De frente, rosto bem visível e iluminado, só você na foto, sem óculos escuros. Pode ser selfie."
            file={person}
            onFile={setPerson}
            icon={Camera}
          />
          <label
            ref={consentRef}
            className={`mt-3 flex items-start gap-2.5 rounded-lg text-[13px] leading-relaxed transition ${
              consentError && !consent ? 'bg-red-50 p-3 font-semibold text-red-700 ring-2 ring-red-400' : 'text-slate-600'
            }`}
          >
            <input
              type="checkbox"
              checked={consent}
              onChange={(e) => {
                setConsent(e.target.checked);
                if (e.target.checked) setConsentError(false);
              }}
              aria-invalid={consentError && !consent}
              className={`mt-0.5 h-4 w-4 shrink-0 ${consentError && !consent ? 'accent-red-600' : 'accent-domu-blue'}`}
            />
            <span>A pessoa da foto sou eu (ou tenho autorização dela) e ela tem 18 anos ou mais. A foto só é usada para criar este vídeo e não fica guardada.</span>
          </label>
        </Step>

        <Step n={3} title="Como é o vídeo">
          <div role="radiogroup" aria-label="Tipo de vídeo" className="grid gap-2 sm:grid-cols-2 2xl:grid-cols-4">
            {VIDEO_STYLES.map((s) => (
              <button
                key={s.id}
                type="button"
                role="radio"
                aria-checked={style === s.id}
                onClick={() => setStyle(s.id)}
                className={`rounded-lg p-3 text-left ring-1 transition ${style === s.id ? 'bg-domu-blue-soft ring-2 ring-domu-blue' : 'bg-white ring-slate-200 hover:ring-slate-300'}`}
              >
                <span className="block text-sm font-semibold text-domu-navy">{s.label}</span>
                <span className="mt-1 block text-xs leading-relaxed text-slate-500">{s.hint}</span>
              </button>
            ))}
          </div>
          <div className="mt-3 flex flex-wrap items-center gap-3">
            <span className="text-sm text-slate-600">Duração</span>
            <Segmented label="Duração" value={duration} onChange={setDuration} options={VIDEO_DURATIONS.map((d) => ({ value: d, label: `${d} s` }))} />
          </div>
          <div className="mt-4">
            <p className="text-sm text-slate-600">Onde acontece</p>
            <div role="radiogroup" aria-label="Lugar do vídeo" className="mt-2 flex flex-wrap gap-1.5">
              {VIDEO_SCENES.map((sc) => (
                <button
                  key={sc.id}
                  type="button"
                  role="radio"
                  aria-checked={scene === sc.id}
                  onClick={() => setScene(sc.id)}
                  className={`rounded-md px-3 py-1.5 text-xs font-semibold ring-1 transition ${scene === sc.id ? 'bg-domu-navy text-white ring-domu-navy' : 'bg-white text-slate-600 ring-slate-200 hover:ring-slate-300'}`}
                >
                  {sc.label}
                </button>
              ))}
            </div>
          </div>
          <div className="mt-4">
            <label htmlFor="video-direction" className="text-sm text-slate-600">
              {style === 'custom' ? 'Descreva a cena' : 'Detalhes da cena (opcional)'}
            </label>
            <textarea
              id="video-direction"
              value={direction}
              maxLength={DIRECTION_MAX}
              onChange={(e) => setDirection(e.target.value)}
              rows={style === 'custom' ? 4 : 2}
              placeholder={
                style === 'custom'
                  ? 'Ex.: Estou na cozinha, pego o produto da bancada, mostro de perto girando devagar e depois olho para a câmera sorrindo. Câmera parada, na altura do rosto.'
                  : 'Ex.: o produto fica na mão direita o tempo todo, câmera parada, sorrindo no final.'
              }
              className={`${field} mt-1.5 py-2.5 text-sm`}
            />
            <p className="mt-1 text-xs text-slate-500">
              {direction.length}/{DIRECTION_MAX}. Quanto mais claro (onde, o que você faz com o produto, como a câmera mostra), mais o vídeo sai como você imaginou.
            </p>
          </div>
        </Step>

        <Step n={4} title="O que você fala no vídeo">
          <div className="flex flex-col gap-2 sm:flex-row">
            <input
              value={notes}
              maxLength={NOTES_MAX}
              onChange={(e) => setNotes(e.target.value)}
              placeholder="Opcional: o que destacar (ex.: cabe na bolsa, ótimo para presente)"
              className={`${field} h-11 flex-1`}
            />
            <button type="button" onClick={write} disabled={writing || !productId} className="btn-ghost h-11 min-h-0 shrink-0 text-sm disabled:opacity-60">
              {writing ? <Loader2 className="h-4 w-4 animate-spin" aria-hidden /> : <Sparkles className="h-4 w-4" aria-hidden />} Escrever com IA
            </button>
          </div>
          {writing && (
            <BusyStatus
              className="mt-2"
              expected={8}
              messages={['Lendo o produto…', 'Pensando no começo que prende…', 'Escrevendo o que você fala…', 'Escrevendo a legenda e as hashtags…']}
            />
          )}
          <textarea
            value={script}
            maxLength={SCRIPT_MAX}
            onChange={(e) => setScript(e.target.value.replace(/["“”]/g, ''))}
            rows={3}
            aria-label="O que você fala"
            placeholder="Ex.: Gente, olha o que eu achei! Tô usando todo dia e amei. Deixei o link na bio."
            className={`${field} mt-2 py-2.5`}
          />
          <p className={`mt-1 text-xs ${words > maxWords ? 'text-red-600' : 'text-slate-500'}`}>
            {words} de até {maxWords} palavras para {duration} segundos. Frases curtas ficam mais naturais.
          </p>
          <label className="mt-3 block text-sm font-medium text-slate-700" htmlFor="video-caption">
            Legenda do post
          </label>
          <textarea
            id="video-caption"
            value={caption}
            maxLength={CAPTION_MAX}
            onChange={(e) => setCaption(e.target.value)}
            rows={3}
            placeholder="A legenda que vai junto no TikTok e no Instagram, com as hashtags."
            className={`${field} mt-1.5 py-2.5 text-sm`}
          />
        </Step>

        <div className="flex flex-col gap-3 border-t border-slate-100 pt-5 sm:flex-row sm:items-center">
          <button type="button" onClick={create} disabled={sending || busy || (!demo && left < videoCredits(duration))} className="btn-primary h-12 min-h-0 disabled:opacity-60">
            {sending ? <Loader2 className="h-4 w-4 animate-spin" aria-hidden /> : <Clapperboard className="h-4 w-4" aria-hidden />}
            {sending ? 'Enviando…' : busy ? 'Espere o vídeo atual' : 'Criar vídeo'}
          </button>
          <p className="text-xs text-slate-500">
            {demo ? 'Demonstração: o vídeo não é criado.' : `${left} de ${state.limit} créditos ainda neste mês (vídeo de até 10 s usa 1, o de 15 s usa 2).`} O vídeo sai vertical,
            com som e a sua voz criada pela IA.
          </p>
        </div>
        {sending && <BusyStatus expected={6} messages={['Enviando as fotos…', 'Conferindo tudo…', 'Começando o vídeo…']} />}
        {!sending && processingSince && (
          <div>
            <BusyStatus startedAt={processingSince} expected={150} messages={VIDEO_STEPS} />
            <p className="mt-1.5 text-xs text-slate-500">Pode sair desta tela: o vídeo continua sendo criado e aparece em &quot;Seus vídeos&quot;.</p>
          </div>
        )}
        {msg && (
          <p role="status" className={`text-sm ${msg.ok ? 'text-emerald-700' : 'text-red-600'}`}>
            {msg.text}
          </p>
        )}
      </section>

      <aside className="panel h-fit p-5 xl:sticky xl:top-6">
        <PanelTitle title="Como vai ficar" hint="Rascunho. No vídeo de verdade você aparece se mexendo e falando." />
        <div className="relative mx-auto mt-4 aspect-[9/16] w-full max-w-[240px] overflow-hidden rounded-xl bg-domu-navy">
          {personUrl ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img src={personUrl} alt="" className="absolute inset-0 h-full w-full object-cover" />
          ) : (
            <div className="absolute inset-0 flex flex-col items-center justify-center gap-2 text-center text-xs text-slate-400">
              <Camera className="h-6 w-6" aria-hidden />
              Sua foto aparece aqui
            </div>
          )}
          {productImage && (
            <span className="absolute bottom-20 right-3 h-20 w-20 overflow-hidden rounded-lg bg-white p-1 shadow-lg">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={productImage} alt="" className="h-full w-full object-contain" />
            </span>
          )}
          {script && <p className="absolute inset-x-3 bottom-3 rounded-md bg-black/60 px-2.5 py-2 text-center text-[12px] font-semibold leading-snug text-white">{script}</p>}
        </div>
        <ul className="mt-4 space-y-1.5 text-xs leading-relaxed text-slate-500">
          <li>Foto boa = vídeo bom: rosto de frente e luz de janela.</li>
          <li>O começo prende: fale do problema ou mostre o produto logo no primeiro segundo.</li>
          <li>Termine chamando para o link na bio (o link da sua loja).</li>
        </ul>
      </aside>
    </div>
  );
}

function VideoCard({ v, onRemake }: { v: AiVideo; onRemake: (v: AiVideo) => void }) {
  const router = useRouter();
  const [copied, setCopied] = useState(false);
  const [pending, start] = useTransition();
  const [confirm, setConfirm] = useState(false);
  const style = VIDEO_STYLES.find((s) => s.id === v.style)?.label ?? '';
  return (
    <div className="panel flex flex-col p-3">
      <div className="relative aspect-[9/16] overflow-hidden rounded-md bg-domu-navy">
        {v.status === 'DONE' && v.url ? (
          <video src={v.url} controls playsInline preload="metadata" className="h-full w-full object-cover" />
        ) : v.status === 'PROCESSING' ? (
          <div className="flex h-full flex-col items-center justify-center gap-3 px-3 text-center text-xs text-slate-300">
            <Loader2 className="h-6 w-6 animate-spin" aria-hidden />
            <BusyStatus dark className="w-full text-left" startedAt={new Date(v.createdAt).getTime()} expected={150} messages={VIDEO_STEPS} />
            <span>Leva de 1 a 5 minutos.</span>
          </div>
        ) : (
          <div className="flex h-full items-center justify-center px-4 text-center text-xs text-red-300">{v.error ?? 'Não deu certo.'}</div>
        )}
      </div>
      <p className="mt-3 line-clamp-1 text-sm font-medium text-slate-800">{v.productTitle}</p>
      <p className="text-xs text-slate-500">
        {style} · {v.duration} s · {new Date(v.createdAt).toLocaleDateString('pt-BR', { day: '2-digit', month: '2-digit' })}
      </p>
      <div className="mt-auto flex flex-wrap gap-2 pt-3">
        {v.status === 'DONE' && v.url && (
          <a href={`${v.url}&download=video-${v.id.slice(0, 8)}.mp4`} className="btn-dark h-9 min-h-0 flex-1 text-xs">
            <Download className="h-3.5 w-3.5" aria-hidden /> Baixar
          </a>
        )}
        {v.caption && v.status === 'DONE' && (
          <button
            type="button"
            onClick={async () => {
              await navigator.clipboard.writeText(v.caption).catch(() => {});
              setCopied(true);
              setTimeout(() => setCopied(false), 2000);
            }}
            className="btn-ghost h-9 min-h-0 flex-1 text-xs"
          >
            {copied ? <Check className="h-3.5 w-3.5" aria-hidden /> : <Copy className="h-3.5 w-3.5" aria-hidden />} {copied ? 'Copiada' : 'Legenda'}
          </button>
        )}
        {v.status !== 'PROCESSING' && (
          <button type="button" onClick={() => onRemake(v)} className="btn-ghost h-9 min-h-0 w-full text-xs">
            <RotateCcw className="h-3.5 w-3.5" aria-hidden /> Refazer com ajustes
          </button>
        )}
        {v.status !== 'PROCESSING' && (
          <button
            type="button"
            aria-label={confirm ? 'Confirmar: apagar vídeo' : 'Apagar vídeo'}
            disabled={pending}
            onClick={() => {
              if (!confirm) return setConfirm(true);
              start(async () => {
                await deleteVideoAction(v.id);
                router.refresh();
              });
            }}
            className={`btn-ghost h-9 min-h-0 text-xs ${confirm ? 'text-red-600' : ''}`}
          >
            <Trash2 className="h-3.5 w-3.5" aria-hidden /> {confirm ? 'Apagar?' : ''}
          </button>
        )}
      </div>
    </div>
  );
}

const HOW = [
  { title: 'Você manda uma foto sua', body: 'Uma selfie de frente já serve. A foto só é usada para criar o vídeo.' },
  { title: 'Escolhe o produto da loja', body: 'A IA usa a foto do anúncio para você aparecer segurando o produto.' },
  { title: 'A IA cria o vídeo falando', body: 'Vídeo vertical de até 15 segundos, com você falando o texto que escolheu.' },
  { title: 'Você posta', body: 'Baixe, cole a legenda pronta e poste no TikTok e no Reels com o link da loja na bio.' },
];

export function VideoStudio({ state, products, demo }: { state: VideoState; products: VideoProduct[]; demo: boolean }) {
  const router = useRouter();
  const processing = state.videos.some((v) => v.status === 'PROCESSING');
  const [seed, setSeed] = useState<AiVideo | null>(null);
  // Enquanto um vídeo está sendo criado, a tela se atualiza sozinha.
  useEffect(() => {
    if (!processing) return;
    const t = setInterval(() => router.refresh(), 8000);
    return () => clearInterval(t);
  }, [processing, router]);

  return (
    <>
      <PageHeader title="Vídeos com IA" subtitle="Você manda uma foto sua, escolhe o produto e a IA cria um vídeo seu falando dele, pronto para o TikTok e o Reels." />
      {!state.allowed ? (
        <>
          <ProGate
            plan="Essencial"
            title="Os vídeos com IA começam no plano Essencial"
            body="Crie vídeos seus falando dos produtos da loja, no estilo dos vídeos de achadinhos, sem gravar nada."
          />
          <HowItWorks />
        </>
      ) : (
        <>
          {!demo && !state.enabled && (
            <p className="mb-4 rounded-lg bg-amber-50 px-4 py-3 text-sm text-amber-800">
              A criação de vídeos ainda não está ligada. Você já pode preparar o texto; avisamos quando liberar.
            </p>
          )}
          <Creator state={state} products={products} demo={demo} seed={seed} />
          {state.videos.length > 0 && (
            <section className="mt-8">
              <PanelTitle
                title="Seus vídeos"
                hint="Os vídeos ficam guardados aqui. Ao postar, marque como feito com IA (no TikTok: Mais opções → Conteúdo gerado por IA; no Instagram: Configurações avançadas → Rótulo de IA)."
              />
              <div className="mt-4 grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5 2xl:grid-cols-6">
                {state.videos.map((v) => (
                  <VideoCard key={v.id} v={v} onRemake={(x) => setSeed({ ...x })} />
                ))}
              </div>
            </section>
          )}
          <HowItWorks />
        </>
      )}
    </>
  );
}

function HowItWorks() {
  return (
    <section className="mt-8">
      <PanelTitle title="Como funciona" />
      <ol className="mt-3 grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
        {HOW.map((h, i) => (
          <li key={h.title} className="panel p-4">
            <span className="flex h-7 w-7 items-center justify-center rounded-md bg-domu-blue-soft text-sm font-bold text-domu-blue">{i + 1}</span>
            <p className="mt-3 text-sm font-semibold text-domu-navy">{h.title}</p>
            <p className="mt-1 text-xs leading-relaxed text-slate-500">{h.body}</p>
          </li>
        ))}
      </ol>
    </section>
  );
}
