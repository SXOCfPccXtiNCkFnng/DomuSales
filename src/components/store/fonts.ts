import { Bricolage_Grotesque, Cormorant_Garamond, Fraunces } from 'next/font/google';
import type { CSSProperties } from 'react';
import type { StoreFont } from '@/lib/store/look';

/*
 * Fontes das lojas. Moderna usa as fontes do site (Plus Jakarta + Instrument Serif, já carregadas
 * no layout); as outras só baixam quando a loja usa. O destaque do título é sempre serifa itálica.
 */
const fraunces = Fraunces({ subsets: ['latin'], variable: '--font-fraunces', style: ['normal', 'italic'], weight: ['400', '600'], display: 'swap' });
const cormorant = Cormorant_Garamond({ subsets: ['latin'], variable: '--font-cormorant', style: ['normal', 'italic'], weight: ['500', '600'], display: 'swap' });
const bricolage = Bricolage_Grotesque({ subsets: ['latin'], variable: '--font-bricolage', weight: ['600', '800'], display: 'swap' });

type FontSet = { className: string; style: CSSProperties };

const vars = (head: string, accent: string, weight: number, tracking: string, scale = 1): CSSProperties =>
  ({ '--store-head': head, '--store-accent': accent, '--store-head-weight': weight, '--store-head-tracking': tracking, '--store-head-scale': scale }) as CSSProperties;

export const FONT_SETS: Record<StoreFont, FontSet> = {
  moderna: { className: '', style: vars('var(--font-display)', 'var(--font-serif)', 800, '-0.035em') },
  elegante: { className: fraunces.variable, style: vars('var(--font-fraunces)', 'var(--font-fraunces)', 600, '-0.02em') },
  delicada: { className: cormorant.variable, style: vars('var(--font-cormorant)', 'var(--font-cormorant)', 600, '-0.01em', 1.12) },
  marcante: { className: bricolage.variable, style: vars('var(--font-bricolage)', 'var(--font-serif)', 800, '-0.04em') },
};

export const fontSet = (f?: StoreFont) => FONT_SETS[f ?? 'moderna'] ?? FONT_SETS.moderna;
