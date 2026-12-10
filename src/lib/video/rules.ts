/**
 * Vídeos com IA (plano Pro): a pessoa manda uma foto dela, escolhe um produto e a IA cria um vídeo
 * vertical dela falando do produto, no estilo dos vídeos de achadinhos do TikTok e do Reels.
 * Regras usadas na tela e no servidor (sem segredo).
 */

export const VIDEO_STYLES = [
  { id: 'review', label: 'Falando para a câmera', hint: 'Selfie em casa, segurando o produto e contando por que gostou.' },
  { id: 'unboxing', label: 'Abrindo a encomenda', hint: 'Na mesa, tirando o produto da caixa e mostrando de perto.' },
  { id: 'demo', label: 'Mostrando o uso', hint: 'Usando o produto no dia a dia, do jeito que ele resolve o problema.' },
] as const;

export type VideoStyle = (typeof VIDEO_STYLES)[number]['id'];
export const isVideoStyle = (v: unknown): v is VideoStyle => VIDEO_STYLES.some((s) => s.id === v);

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
