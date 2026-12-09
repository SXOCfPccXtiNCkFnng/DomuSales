import { Bricolage_Grotesque, Cormorant_Garamond, Fraunces, Manrope, Montserrat, Nunito, Playfair_Display } from 'next/font/google';
import type { CSSProperties } from 'react';
import type { StoreFont } from '@/lib/store/look';

/*
 * Fontes das lojas: de propósito, nenhuma é a do site da Domu (Plus Jakarta + serifa itálica),
 * para cada loja ter cara própria. Só baixam quando a loja usa. O título fica numa fonte só
 * (sem a palavra em itálico, que é a marca da Domu).
 */
const manrope = Manrope({ subsets: ['latin'], variable: '--font-manrope', weight: ['600', '800'], display: 'swap' });
const montserrat = Montserrat({ subsets: ['latin'], variable: '--font-montserrat', weight: ['600', '800'], display: 'swap' });
const nunito = Nunito({ subsets: ['latin'], variable: '--font-nunito', weight: ['700', '900'], display: 'swap' });
const bricolage = Bricolage_Grotesque({ subsets: ['latin'], variable: '--font-bricolage', weight: ['600', '800'], display: 'swap' });
const fraunces = Fraunces({ subsets: ['latin'], variable: '--font-fraunces', weight: ['400', '600'], display: 'swap' });
const playfair = Playfair_Display({ subsets: ['latin'], variable: '--font-playfair', weight: ['600', '800'], display: 'swap' });
const cormorant = Cormorant_Garamond({ subsets: ['latin'], variable: '--font-cormorant', weight: ['500', '600'], display: 'swap' });

type FontSet = { className: string; style: CSSProperties };

const vars = (font: string, weight: number, tracking: string, scale = 1): CSSProperties =>
  ({
    '--store-head': font,
    '--store-accent': font,
    '--store-accent-style': 'normal',
    '--store-accent-weight': weight,
    '--store-head-weight': weight,
    '--store-head-tracking': tracking,
    '--store-head-scale': scale,
  }) as CSSProperties;

export const FONT_SETS: Record<StoreFont, FontSet> = {
  moderna: { className: manrope.variable, style: vars('var(--font-manrope)', 800, '-0.03em') },
  geometrica: { className: montserrat.variable, style: vars('var(--font-montserrat)', 800, '-0.03em', 0.95) },
  amigavel: { className: nunito.variable, style: vars('var(--font-nunito)', 900, '-0.02em') },
  marcante: { className: bricolage.variable, style: vars('var(--font-bricolage)', 800, '-0.04em') },
  elegante: { className: fraunces.variable, style: vars('var(--font-fraunces)', 600, '-0.02em') },
  classica: { className: playfair.variable, style: vars('var(--font-playfair)', 800, '-0.015em') },
  delicada: { className: cormorant.variable, style: vars('var(--font-cormorant)', 600, '-0.01em', 1.12) },
};

export const fontSet = (f?: StoreFont) => FONT_SETS[f ?? 'moderna'] ?? FONT_SETS.moderna;
