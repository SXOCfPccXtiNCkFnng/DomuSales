/**
 * Vídeos com IA (planos Essencial e Pro, em créditos): a pessoa manda uma foto dela, escolhe um produto e a IA cria um vídeo
 * vertical dela falando do produto, no estilo dos vídeos de achadinhos do TikTok e do Reels.
 * Regras usadas na tela e no servidor (sem segredo).
 */

export const VIDEO_STYLES = [
  { id: 'review', label: 'Falando para a câmera', hint: 'Selfie em casa, segurando o produto e contando por que gostou.' },
  { id: 'unboxing', label: 'Abrindo a encomenda', hint: 'Na mesa, tirando o produto da caixa e mostrando de perto.' },
  { id: 'demo', label: 'Mostrando o uso', hint: 'Usando o produto no dia a dia, do jeito que ele resolve o problema.' },
  { id: 'custom', label: 'Do meu jeito', hint: 'Você descreve a cena: onde está, o que faz com o produto, como a câmera mostra.' },
] as const;

export type VideoStyle = (typeof VIDEO_STYLES)[number]['id'];
export const isVideoStyle = (v: unknown): v is VideoStyle => VIDEO_STYLES.some((s) => s.id === v);

/** Onde o vídeo acontece. "auto": a IA escolhe um lugar de casa que combine com o tipo de vídeo. */
export const VIDEO_SCENES = [
  { id: 'auto', label: 'A IA escolhe', prompt: '' },
  { id: 'quarto', label: 'Quarto', prompt: 'a cozy bedroom' },
  { id: 'sala', label: 'Sala', prompt: 'a bright living room' },
  { id: 'cozinha', label: 'Cozinha', prompt: 'a home kitchen' },
  { id: 'banheiro', label: 'Banheiro', prompt: 'a clean bathroom, in front of the mirror' },
  { id: 'escritorio', label: 'Escritório', prompt: 'a home office desk' },
  { id: 'academia', label: 'Academia', prompt: 'a gym' },
  { id: 'carro', label: 'Carro', prompt: 'inside a parked car, sitting in the driver seat' },
  { id: 'rua', label: 'Ao ar livre', prompt: 'outdoors on a sunny street or park' },
] as const;
export type VideoScene = (typeof VIDEO_SCENES)[number]['id'];
export const isVideoScene = (v: unknown): v is VideoScene => VIDEO_SCENES.some((s) => s.id === v);
/** Detalhes da cena escritos pela pessoa (obrigatório no "Do meu jeito"; nos outros, ajustes opcionais). */
export const DIRECTION_MAX = 400;

/** Duração em segundos (o modelo aceita de 3 a 15). */
export const VIDEO_DURATIONS = [8, 10, 15] as const;
export type VideoDuration = (typeof VIDEO_DURATIONS)[number];
export const isVideoDuration = (v: unknown): v is VideoDuration => VIDEO_DURATIONS.includes(Number(v) as VideoDuration);

/** Cerca de 2,4 palavras por segundo de fala, com folga no começo e no fim. */
export const wordsFor = (seconds: number) => Math.round(seconds * 2.2);
export const SCRIPT_MAX = 300;
export const NOTES_MAX = 200;
export const CAPTION_MAX = 600;
/** Foto da pessoa e do produto, já reduzidas no navegador. */
export const PHOTO_MAX_BYTES = 2_500_000;

export const countWords = (s: string) => s.trim().split(/\s+/).filter(Boolean).length;

export type VideoStatus = 'PROCESSING' | 'DONE' | 'FAILED';
