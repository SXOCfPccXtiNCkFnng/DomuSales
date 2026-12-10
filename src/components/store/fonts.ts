import localFont from 'next/font/local';
import type { CSSProperties } from 'react';
import type { StoreFont } from '@/lib/store/look';

/*
 * Fontes das lojas: de propósito, nenhuma é a do site da Domu (Plus Jakarta + serifa itálica),
 * para cada loja ter cara própria. Só baixam quando a loja usa. O título fica numa fonte só
 * (sem a palavra em itálico, que é a marca da Domu).
 * Os arquivos ficam em src/fonts (baixados do Google Fonts, licença OFL): o build não depende do Google.
 */
const manrope = localFont({ src: '../../fonts/manrope-normal.woff2', weight: '600 800', variable: '--font-manrope', display: 'swap' });
const montserrat = localFont({ src: '../../fonts/montserrat-normal.woff2', weight: '600 800', variable: '--font-montserrat', display: 'swap' });
const nunito = localFont({ src: '../../fonts/nunito-normal.woff2', weight: '700 900', variable: '--font-nunito', display: 'swap' });
const bricolage = localFont({ src: '../../fonts/bricolage-normal.woff2', weight: '600 800', variable: '--font-bricolage', display: 'swap' });
const fraunces = localFont({ src: '../../fonts/fraunces-normal.woff2', weight: '400 600', variable: '--font-fraunces', display: 'swap', fallback: ['Georgia', 'serif'], adjustFontFallback: 'Times New Roman' });
const playfair = localFont({ src: '../../fonts/playfair-normal.woff2', weight: '600 800', variable: '--font-playfair', display: 'swap', fallback: ['Georgia', 'serif'], adjustFontFallback: 'Times New Roman' });
const cormorant = localFont({ src: '../../fonts/cormorant-normal.woff2', weight: '500 600', variable: '--font-cormorant', display: 'swap', fallback: ['Georgia', 'serif'], adjustFontFallback: 'Times New Roman' });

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
