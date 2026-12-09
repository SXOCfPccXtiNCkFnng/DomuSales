/**
 * Estilos do topo e fontes que a pessoa escolhe para a loja.
 * Lista fechada: o servidor só aceita estes valores (e a coluna no banco tem CHECK, ver 0011).
 */

export const HERO_STYLES = [
  { id: 'classico', label: 'Clássico', hint: 'Texto à esquerda, foto ao fundo' },
  { id: 'centro', label: 'Centralizado', hint: 'Texto no meio, foto inteira ao fundo' },
  { id: 'dividido', label: 'Dividido', hint: 'Fundo claro com a foto ao lado' },
] as const;
export type HeroStyle = (typeof HERO_STYLES)[number]['id'];

export const STORE_FONTS = [
  { id: 'moderna', label: 'Padrão', hint: 'Limpa, de loja grande' },
  { id: 'geometrica', label: 'Geométrica', hint: 'Firme e atual' },
  { id: 'amigavel', label: 'Amigável', hint: 'Arredondada e leve' },
  { id: 'marcante', label: 'Marcante', hint: 'Forte e descontraída' },
  { id: 'elegante', label: 'Elegante', hint: 'Serifa com personalidade' },
  { id: 'classica', label: 'Clássica', hint: 'Serifa de revista' },
  { id: 'delicada', label: 'Delicada', hint: 'Fina, boa para beleza e moda' },
] as const;
export type StoreFont = (typeof STORE_FONTS)[number]['id'];

export const DEFAULT_HERO: HeroStyle = 'classico';
export const DEFAULT_FONT: StoreFont = 'moderna';

export const isHeroStyle = (v: unknown): v is HeroStyle => HERO_STYLES.some((s) => s.id === v);
export const isStoreFont = (v: unknown): v is StoreFont => STORE_FONTS.some((f) => f.id === v);
