'use client';

import { uploadStoreImageAction } from './ai-actions';
import { UPLOAD_MAX_BYTES } from './rules';

/**
 * Prepara uma foto escolhida no celular ou no computador: confere o tipo, reduz no navegador
 * (WebP) e envia. Com o banco ligado vai para o Storage; na demonstração vira data URL.
 */
export async function prepareAndUpload(file: File, opts: { maxWidth: number; storage: boolean }): Promise<string> {
  if (!/^image\/(jpeg|png|webp)$/.test(file.type)) throw new Error('Use uma foto JPG, PNG ou WebP.');
  if (file.size > 15 * 1024 * 1024) throw new Error('Foto grande demais. Use uma de até 15 MB.');
  const blob = await shrink(file, opts.maxWidth);
  if (blob.size > UPLOAD_MAX_BYTES) throw new Error('Mesmo reduzida, a foto ficou grande. Tente outra.');
  if (!opts.storage) return toDataUrl(blob);
  const data = new FormData();
  data.append('file', new File([blob], 'foto.webp', { type: blob.type }));
  const r = await uploadStoreImageAction(data);
  if (!r.ok) throw new Error(r.message);
  return r.url;
}

async function shrink(f: File, maxWidth: number): Promise<Blob> {
  const bmp = await createImageBitmap(f);
  const scale = Math.min(1, maxWidth / bmp.width);
  const canvas = document.createElement('canvas');
  canvas.width = Math.round(bmp.width * scale);
  canvas.height = Math.round(bmp.height * scale);
  canvas.getContext('2d')!.drawImage(bmp, 0, 0, canvas.width, canvas.height);
  bmp.close();
  return new Promise((resolve, reject) => canvas.toBlob((b) => (b ? resolve(b) : reject(new Error('Não deu para ler essa foto.'))), 'image/webp', 0.82));
}

const toDataUrl = (b: Blob) =>
  new Promise<string>((resolve, reject) => {
    const r = new FileReader();
    r.onload = () => resolve(String(r.result));
    r.onerror = () => reject(new Error('Não deu para ler essa foto.'));
    r.readAsDataURL(b);
  });
