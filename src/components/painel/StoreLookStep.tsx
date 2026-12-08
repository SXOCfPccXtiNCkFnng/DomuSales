'use client';

import { useRef, useState } from 'react';
import { Check, ImageOff, Loader2, PenLine, RefreshCw, Upload, Wand2 } from 'lucide-react';
import { createStoreImageAction, writeStoreTextsAction } from '@/lib/store/ai-actions';
import { prepareAndUpload } from '@/lib/store/image-client';
import {
  ABOUT_MAX,
  HEADLINE_MAX,
  HIGHLIGHT_TEXT_MAX,
  HIGHLIGHT_TITLE_MAX,
  STORE_COLORS,
  TAGLINE_MAX,
  type Highlight,
  type StoreErrors,
} from '@/lib/store/rules';
import type { StoreBrief } from '@/lib/ai/store-ai';
import { HERO_STYLES, STORE_FONTS, type HeroStyle, type StoreFont } from '@/lib/store/look';
import { fontSet } from '@/components/store/fonts';

const input =
  'h-11 w-full rounded-md bg-white px-3 text-[15px] text-domu-ink outline-none ring-1 ring-slate-300 transition placeholder:text-slate-400 focus:ring-2 focus:ring-domu-blue aria-[invalid=true]:ring-red-400';

type Mode = 'ia' | 'upload' | 'none';
export type Look = {
  color: string;
  heroImage: string;
  headline: string;
  tagline: string;
  about: string;
  highlights: Highlight[];
  hint: string;
  heroStyle: HeroStyle;
  font: StoreFont;
};

/**
 * Passo "Visual e textos": cor, imagem de fundo (IA, foto enviada ou nenhuma) e os textos
 * da loja, que a IA pode escrever a partir do nome e dos produtos. Tudo fica editável.
 */
export default function StoreLookStep({
  look,
  set,
  brief,
  status,
  errors,
}: {
  look: Look;
  set: <K extends keyof Look>(key: K, value: Look[K]) => void;
  brief: StoreBrief;
  status: { ai: boolean; storage: boolean };
  errors: StoreErrors;
}) {
  const [mode, setMode] = useState<Mode>(look.heroImage ? (look.heroImage.startsWith('/fundos/') || look.heroImage.startsWith('data:') ? 'ia' : 'upload') : 'ia');
  const [imgBusy, setImgBusy] = useState(false);
  const [txtBusy, setTxtBusy] = useState(false);
  const [imgNote, setImgNote] = useState<string | null>(null);
  const [imgError, setImgError] = useState<string | null>(null);
  const [txtNote, setTxtNote] = useState<string | null>(null);
  const [txtError, setTxtError] = useState<string | null>(null);
  const file = useRef<HTMLInputElement>(null);

  const makeImage = async () => {
    setImgBusy(true);
    setImgError(null);
    const r = await createStoreImageAction({ ...brief, hint: look.hint }, look.heroImage || undefined);
    setImgBusy(false);
    if (!r.ok) return setImgError(r.message);
    set('heroImage', r.url);
    setImgNote(
      r.source === 'ia'
        ? 'Imagem criada pela IA para a sua loja. Não gostou? Crie outra.'
        : status.ai
          ? 'A IA não respondeu agora, então escolhemos uma foto que combina com a sua loja.'
          : 'Modo demonstração: sem a chave da IA, escolhemos uma foto pronta que combina com os seus produtos.',
    );
  };

  const onFile = async (f: File | undefined) => {
    setImgError(null);
    if (!f) return;
    setImgBusy(true);
    try {
      set('heroImage', await prepareAndUpload(f, { maxWidth: 1920, storage: status.storage }));
      setImgNote('Foto pronta. Ela aparece atrás do texto, um pouco escurecida para o texto ficar legível.');
    } catch (e) {
      setImgError(e instanceof Error ? e.message : 'Não deu para usar essa foto.');
    } finally {
      setImgBusy(false);
      if (file.current) file.current.value = '';
    }
  };

  const writeTexts = async () => {
    setTxtBusy(true);
    setTxtError(null);
    const r = await writeStoreTextsAction({ ...brief, hint: look.hint });
    setTxtBusy(false);
    if (!r.ok) return setTxtError(r.message);
    set('headline', r.texts.headline);
    set('tagline', r.texts.tagline);
    set('about', r.texts.about);
    set('highlights', padHighlights(r.texts.highlights));
    setTxtNote(
      r.source === 'ia'
        ? 'Textos escritos pela IA com base no nome e nos produtos. Revise e ajuste do seu jeito.'
        : status.ai
          ? 'A IA não respondeu agora, então usamos um modelo pronto. Revise e ajuste do seu jeito.'
          : 'Modo demonstração: sem a chave da IA, usamos um modelo pronto para o tema da sua loja. Revise e ajuste do seu jeito.',
    );
  };

  const setHighlight = (i: number, key: keyof Highlight, v: string) => {
    const list = padHighlights(look.highlights).map((h, j) => (j === i ? { ...h, [key]: v } : h));
    set('highlights', list);
  };

  return (
    <div className="grid gap-8">
      <div>
        <p className="text-xs font-semibold text-domu-blue">Passo 3 de 4</p>
        <h2 className="mt-1 font-display text-xl font-bold tracking-tight text-domu-navy">Visual e textos</h2>
        <p className="mt-1 text-sm text-slate-500">A IA usa o nome da loja e os produtos que você escolheu, para tudo combinar. Você pode mudar o que quiser.</p>
      </div>

      {/* Sobre a loja (guia a IA) */}
      <div className="grid gap-1.5">
        <label htmlFor="look-hint" className="text-sm font-medium text-slate-700">
          Conte em poucas palavras como é a sua loja <span className="font-normal text-slate-400">(opcional, ajuda a IA)</span>
        </label>
        <input
          id="look-hint"
          value={look.hint}
          maxLength={240}
          onChange={(e) => set('hint', e.target.value)}
          placeholder="Ex.: maquiagem e skincare para o dia a dia, com um clima leve e feminino"
          className={input}
        />
      </div>

      {/* Cor */}
      <div className="grid gap-2">
        <p className="text-sm font-medium text-slate-700">Cor da loja</p>
        <div className="flex flex-wrap items-center gap-2" role="radiogroup" aria-label="Cor da loja">
          {STORE_COLORS.map((c) => (
            <button
              key={c}
              type="button"
              role="radio"
              aria-checked={look.color === c}
              aria-label={`Cor ${c}`}
              onClick={() => set('color', c)}
              className={`flex h-11 w-11 items-center justify-center rounded-md transition active:scale-95 ${look.color === c ? 'ring-2 ring-domu-navy ring-offset-2' : 'hover:scale-105'}`}
              style={{ background: c }}
            >
              {look.color === c && <Check className="h-4 w-4 text-white" aria-hidden />}
            </button>
          ))}
          <label className="flex h-11 cursor-pointer items-center gap-2 rounded-md px-3 text-sm text-slate-600 ring-1 ring-slate-300 hover:ring-slate-400">
            <input type="color" value={look.color} onChange={(e) => set('color', e.target.value)} className="h-6 w-6 cursor-pointer rounded border-0 bg-transparent p-0" />
            Outra cor
          </label>
        </div>
      </div>

      {/* Estilo do topo */}
      <div className="grid gap-2">
        <p className="text-sm font-medium text-slate-700">Estilo do topo</p>
        <div role="radiogroup" aria-label="Estilo do topo" className="grid grid-cols-3 gap-2">
          {HERO_STYLES.map((s) => {
            const on = look.heroStyle === s.id;
            return (
              <button
                key={s.id}
                type="button"
                role="radio"
                aria-checked={on}
                onClick={() => set('heroStyle', s.id)}
                className={`flex flex-col gap-2 rounded-md p-2 text-left transition ${on ? 'bg-domu-blue-soft ring-2 ring-domu-blue' : 'bg-slate-50 hover:bg-slate-100'}`}
              >
                <HeroSketch style={s.id} color={look.color} />
                <span className="px-0.5">
                  <span className={`block text-[13px] font-semibold ${on ? 'text-domu-blue' : 'text-slate-700'}`}>{s.label}</span>
                  <span className="hidden text-[11px] leading-tight text-slate-500 sm:block">{s.hint}</span>
                </span>
              </button>
            );
          })}
        </div>
      </div>

      {/* Fonte */}
      <div className="grid gap-2">
        <p className="text-sm font-medium text-slate-700">Fonte dos títulos</p>
        <div role="radiogroup" aria-label="Fonte dos títulos" className="grid grid-cols-2 gap-2 lg:grid-cols-4">
          {STORE_FONTS.map((f) => {
            const on = look.font === f.id;
            const fs = fontSet(f.id);
            return (
              <button
                key={f.id}
                type="button"
                role="radio"
                aria-checked={on}
                onClick={() => set('font', f.id)}
                className={`${fs.className} flex flex-col rounded-md px-3 py-3 text-left transition ${on ? 'bg-domu-blue-soft ring-2 ring-domu-blue' : 'bg-slate-50 hover:bg-slate-100'}`}
                style={fs.style}
              >
                <span className="store-head text-[1.6rem] leading-none text-domu-navy" style={{ fontSize: 'calc(1.6rem * var(--store-head-scale, 1))' }}>
                  Sua <span className="store-accent">loja</span>
                </span>
                <span className={`mt-2 text-[13px] font-semibold ${on ? 'text-domu-blue' : 'text-slate-700'}`}>{f.label}</span>
                <span className="text-[11px] leading-tight text-slate-500">{f.hint}</span>
              </button>
            );
          })}
        </div>
      </div>

      {/* Imagem de fundo */}
      <div className="grid gap-3">
        <p className="text-sm font-medium text-slate-700">Imagem de fundo do topo</p>
        <div role="tablist" aria-label="Imagem de fundo" className="grid grid-cols-3 gap-2">
          {(
            [
              { id: 'ia', label: 'Criar com IA', icon: Wand2 },
              { id: 'upload', label: 'Enviar foto', icon: Upload },
              { id: 'none', label: 'Sem imagem', icon: ImageOff },
            ] as const
          ).map((o) => (
            <button
              key={o.id}
              type="button"
              role="tab"
              aria-selected={mode === o.id}
              onClick={() => {
                setMode(o.id);
                setImgError(null);
                setImgNote(null);
                if (o.id === 'none') set('heroImage', '');
              }}
              className={`flex min-h-[64px] flex-col items-center justify-center gap-1.5 rounded-md text-[13px] font-semibold transition ${
                mode === o.id ? 'bg-domu-blue-soft text-domu-blue ring-2 ring-domu-blue' : 'bg-slate-50 text-slate-600 hover:bg-slate-100'
              }`}
            >
              <o.icon className="h-[18px] w-[18px]" aria-hidden />
              {o.label}
            </button>
          ))}
        </div>

        {mode !== 'none' && (
          <div className="grid gap-3 rounded-lg bg-slate-50 p-4">
            {look.heroImage ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img src={look.heroImage} alt="Imagem de fundo escolhida" className="aspect-[16/7] w-full rounded-md object-cover" />
            ) : (
              <div className="flex aspect-[16/7] w-full items-center justify-center rounded-md bg-white text-sm text-slate-400 ring-1 ring-dashed ring-slate-300">
                {mode === 'ia' ? 'A imagem criada aparece aqui' : 'A foto enviada aparece aqui'}
              </div>
            )}
            <div className="flex flex-wrap items-center gap-2">
              {mode === 'ia' ? (
                <button type="button" onClick={makeImage} disabled={imgBusy || !brief.name.trim()} className="btn-dark h-11 min-h-0 disabled:opacity-60">
                  {imgBusy ? <Loader2 className="h-4 w-4 animate-spin" aria-hidden /> : look.heroImage ? <RefreshCw className="h-4 w-4" aria-hidden /> : <Wand2 className="h-4 w-4" aria-hidden />}
                  {imgBusy ? 'Criando a imagem…' : look.heroImage ? 'Criar outra' : 'Criar imagem com IA'}
                </button>
              ) : (
                <>
                  <input ref={file} type="file" accept="image/jpeg,image/png,image/webp" className="sr-only" id="look-file" onChange={(e) => onFile(e.target.files?.[0])} />
                  <label htmlFor="look-file" className={`btn-dark h-11 min-h-0 cursor-pointer ${imgBusy ? 'pointer-events-none opacity-60' : ''}`}>
                    {imgBusy ? <Loader2 className="h-4 w-4 animate-spin" aria-hidden /> : <Upload className="h-4 w-4" aria-hidden />}
                    {imgBusy ? 'Enviando…' : look.heroImage ? 'Trocar foto' : 'Escolher foto'}
                  </label>
                  <span className="text-xs text-slate-500">JPG, PNG ou WebP. Foto deitada (horizontal) fica melhor.</span>
                </>
              )}
            </div>
            {imgError && <p className="text-[13px] text-red-600" role="alert">{imgError}</p>}
            {!imgError && imgNote && <p className="text-[13px] text-slate-600">{imgNote}</p>}
            {errors.heroImage && <p className="text-[13px] text-red-600">{errors.heroImage}</p>}
          </div>
        )}
      </div>

      {/* Textos */}
      <div className="grid gap-4">
        <div className="flex flex-wrap items-end justify-between gap-3">
          <div>
            <p className="text-sm font-medium text-slate-700">Textos da loja</p>
            <p className="text-xs text-slate-500">Escreva você ou peça para a IA escrever. Depois é só ajustar.</p>
          </div>
          <button type="button" onClick={writeTexts} disabled={txtBusy || !brief.name.trim()} className="btn-primary h-11 min-h-0 disabled:opacity-60">
            {txtBusy ? <Loader2 className="h-4 w-4 animate-spin" aria-hidden /> : <PenLine className="h-4 w-4" aria-hidden />}
            {txtBusy ? 'Escrevendo…' : look.headline ? 'Escrever de novo com IA' : 'Escrever com IA'}
          </button>
        </div>
        {txtError && <p className="text-[13px] text-red-600" role="alert">{txtError}</p>}
        {!txtError && txtNote && <p className="rounded-md bg-domu-blue-soft/60 px-3.5 py-2.5 text-[13px] text-domu-navy">{txtNote}</p>}

        <TextField id="look-headline" label="Frase do topo" value={look.headline} max={HEADLINE_MAX} error={errors.headline} placeholder="Ex.: Os achados que eu uso e indico de verdade" onChange={(v) => set('headline', v)} />
        <TextField id="look-tagline" label="Frase de apoio" value={look.tagline} max={TAGLINE_MAX} error={errors.tagline} placeholder="Ex.: Beleza e casa, das lojas que você já conhece." onChange={(v) => set('tagline', v)} />
        <TextField
          id="look-about"
          label="Sobre a loja"
          value={look.about}
          max={ABOUT_MAX}
          error={errors.about}
          rows={4}
          placeholder="Conte quem você é e por que escolheu esses produtos."
          onChange={(v) => set('about', v)}
        />

        <div className="grid gap-2">
          <p className="text-sm font-medium text-slate-700">Destaques <span className="font-normal text-slate-400">(até 3, aparecem logo abaixo do topo)</span></p>
          <div className="grid gap-3 lg:grid-cols-3">
            {padHighlights(look.highlights).map((h, i) => (
              <div key={i} className="grid gap-2 rounded-md bg-slate-50 p-3">
                <input
                  value={h.title}
                  maxLength={HIGHLIGHT_TITLE_MAX}
                  onChange={(e) => setHighlight(i, 'title', e.target.value)}
                  placeholder={['Ex.: Compra segura', 'Ex.: Escolhidos a dedo', 'Ex.: Pronta entrega'][i]}
                  aria-label={`Título do destaque ${i + 1}`}
                  className={`${input} h-10 text-sm font-semibold`}
                />
                <textarea
                  value={h.text}
                  maxLength={HIGHLIGHT_TEXT_MAX}
                  onChange={(e) => setHighlight(i, 'text', e.target.value)}
                  rows={2}
                  placeholder="Uma frase curta"
                  aria-label={`Texto do destaque ${i + 1}`}
                  className={`${input} h-auto resize-none py-2 text-sm`}
                />
              </div>
            ))}
          </div>
          {errors.highlights && <p className="text-[13px] text-red-600">{errors.highlights}</p>}
        </div>
      </div>
    </div>
  );
}

function TextField({
  id,
  label,
  value,
  max,
  error,
  placeholder,
  rows,
  onChange,
}: {
  id: string;
  label: string;
  value: string;
  max: number;
  error?: string;
  placeholder?: string;
  rows?: number;
  onChange: (v: string) => void;
}) {
  return (
    <div className="grid gap-1.5">
      <div className="flex items-baseline justify-between">
        <label htmlFor={id} className="text-sm font-medium text-slate-700">
          {label}
        </label>
        <span className="text-xs tabular-nums text-slate-400">
          {value.length}/{max}
        </span>
      </div>
      {rows ? (
        <textarea id={id} value={value} maxLength={max} rows={rows} placeholder={placeholder} onChange={(e) => onChange(e.target.value)} aria-invalid={Boolean(error)} className={`${input} h-auto resize-none py-2.5 leading-relaxed`} />
      ) : (
        <input id={id} value={value} maxLength={max} placeholder={placeholder} onChange={(e) => onChange(e.target.value)} aria-invalid={Boolean(error)} className={input} />
      )}
      {error && <p className="text-[13px] text-red-600">{error}</p>}
    </div>
  );
}

/** Desenho simples de cada estilo do topo. */
function HeroSketch({ style, color }: { style: HeroStyle; color: string }) {
  const bar = (w: string, cls = 'bg-white/90') => <span className={`block h-1.5 rounded-sm ${cls}`} style={{ width: w }} />;
  if (style === 'dividido')
    return (
      <span className="grid aspect-[16/9] grid-cols-2 items-center gap-1.5 rounded bg-white p-2 ring-1 ring-slate-200" aria-hidden>
        <span className="grid gap-1">
          {bar('90%', 'bg-domu-navy')}
          {bar('70%', 'bg-domu-navy')}
          {bar('50%', 'bg-slate-300')}
        </span>
        <span className="h-full rounded-sm" style={{ background: `linear-gradient(135deg, ${color}, ${color}88)` }} />
      </span>
    );
  return (
    <span
      className={`flex aspect-[16/9] flex-col justify-center gap-1 rounded p-2 ${style === 'centro' ? 'items-center' : 'items-start'}`}
      style={{ background: `linear-gradient(${style === 'centro' ? '180deg' : '90deg'}, #0B0C10 ${style === 'centro' ? '0%' : '35%'}, ${color})` }}
      aria-hidden
    >
      {bar('60%')}
      {bar('45%')}
      {bar('35%', 'bg-white/50')}
    </span>
  );
}

export const padHighlights = (list: Highlight[]): Highlight[] => [0, 1, 2].map((i) => list[i] ?? { title: '', text: '' });
