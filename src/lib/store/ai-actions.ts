'use server';

import { randomUUID } from 'node:crypto';
import { headers } from 'next/headers';
import { supabaseAdmin } from '@/lib/supabase';
import { currentAccount } from '@/lib/auth/session';
import { aiEnabled, createBackground, writeTexts, type StoreBrief, type StoreTexts } from '@/lib/ai/store-ai';
import { UPLOAD_MAX_BYTES } from './rules';

const BUCKET = 'lojas';

/* Limite de uso por dia (a IA custa por chamada). Fica na memória do servidor:
   protege contra abuso simples; um limite exato por conta vem com a tabela de uso. */
const LIMITS = { texts: 30, images: 12, uploads: 30 };
const usage = new Map<string, { day: string; texts: number; images: number; uploads: number }>();

async function who() {
  const account = await currentAccount();
  if (account) return { id: account.id, account };
  const h = await headers();
  const ip = (h.get('x-forwarded-for') ?? '').split(',')[0].trim() || 'local';
  return { id: `ip:${ip}`, account: null };
}

function spend(id: string, kind: keyof typeof LIMITS): boolean {
  const day = new Date().toISOString().slice(0, 10);
  const u = usage.get(id);
  const cur = u && u.day === day ? u : { day, texts: 0, images: 0, uploads: 0 };
  if (cur[kind] >= LIMITS[kind]) return false;
  cur[kind] += 1;
  usage.set(id, cur);
  return true;
}

/** Com o banco ligado, a IA e o envio de fotos só funcionam para quem está logado. */
async function guard(kind: keyof typeof LIMITS): Promise<{ ok: true; accountId: string | null } | { ok: false; message: string }> {
  const db = supabaseAdmin();
  const { id, account } = await who();
  if (db && !account) return { ok: false, message: 'Sua sessão terminou. Entre de novo.' };
  if (!spend(id, kind)) return { ok: false, message: 'Você chegou ao limite de hoje. Tente de novo amanhã.' };
  return { ok: true, accountId: account?.id ?? null };
}

function toBrief(input: StoreBrief): StoreBrief {
  return {
    name: String(input?.name ?? '').slice(0, 60),
    hint: String(input?.hint ?? '').slice(0, 240),
    color: /^#[0-9a-fA-F]{6}$/.test(String(input?.color)) ? input.color : '#0560F0',
    products: (Array.isArray(input?.products) ? input.products : []).slice(0, 30).map((p) => ({
      title: String(p?.title ?? '').slice(0, 160),
      category: p?.category ? String(p.category).slice(0, 60) : undefined,
      own: Boolean(p?.own),
      channel: String(p?.channel ?? '').slice(0, 30),
    })),
  };
}

export type TextsResult = { ok: true; texts: StoreTexts; source: 'ia' | 'modelo' } | { ok: false; message: string };

/** "Escrever com IA": headline, frase, sobre e 3 destaques, a partir do nome e dos produtos. */
export async function writeStoreTextsAction(input: StoreBrief): Promise<TextsResult> {
  const g = await guard('texts');
  if (!g.ok) return g;
  const brief = toBrief(input);
  if (!brief.name.trim()) return { ok: false, message: 'Dê um nome para a loja primeiro.' };
  const { texts, source } = await writeTexts(brief);
  return { ok: true, texts, source };
}

export type ImageResult = { ok: true; url: string; source: 'ia' | 'biblioteca' } | { ok: false; message: string };

async function uploadToStorage(accountId: string, bytes: Buffer, contentType: string, ext: string) {
  const db = supabaseAdmin()!;
  const path = `${accountId}/${randomUUID()}.${ext}`;
  const { error } = await db.storage.from(BUCKET).upload(path, bytes, { contentType, upsert: false, cacheControl: '31536000' });
  if (error) throw new Error(error.message);
  return db.storage.from(BUCKET).getPublicUrl(path).data.publicUrl;
}

/** "Criar com IA": imagem de fundo pensada para a loja (sem IA: a foto pronta do tema). */
export async function createStoreImageAction(input: StoreBrief, avoid?: string): Promise<ImageResult> {
  const g = await guard('images');
  if (!g.ok) return g;
  const brief = toBrief(input);
  const { image, source } = await createBackground(brief, avoid);
  if (image.kind === 'library') return { ok: true, url: image.src, source };
  // Imagem nova da IA: com o banco ligado vai para o Storage; na demonstração volta direto para a tela.
  if (supabaseAdmin() && g.accountId) {
    try {
      const ext = image.mime.includes('jpeg') ? 'jpg' : image.mime.includes('webp') ? 'webp' : 'png';
      const url = await uploadToStorage(g.accountId, Buffer.from(image.base64, 'base64'), image.mime, ext);
      return { ok: true, url, source };
    } catch {
      return { ok: false, message: 'A imagem foi criada, mas não deu para salvar. Tente de novo.' };
    }
  }
  return { ok: true, url: `data:${image.mime};base64,${image.base64}`, source };
}

/** Confere pelo conteúdo (não pelo nome do arquivo) se é mesmo uma imagem JPEG, PNG ou WebP. */
function sniff(b: Buffer): { mime: string; ext: string } | null {
  if (b.length > 12 && b[0] === 0xff && b[1] === 0xd8 && b[2] === 0xff) return { mime: 'image/jpeg', ext: 'jpg' };
  if (b.length > 8 && b.subarray(0, 8).equals(Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]))) return { mime: 'image/png', ext: 'png' };
  if (b.length > 12 && b.subarray(0, 4).toString('ascii') === 'RIFF' && b.subarray(8, 12).toString('ascii') === 'WEBP') return { mime: 'image/webp', ext: 'webp' };
  return null;
}

/** "Enviar foto": guarda a foto de fundo no Storage (só com o banco ligado). */
export async function uploadStoreImageAction(data: FormData): Promise<ImageResult> {
  if (!supabaseAdmin()) return { ok: false, message: 'O envio de fotos funciona quando o banco estiver ligado.' };
  const g = await guard('uploads');
  if (!g.ok) return g;
  if (!g.accountId) return { ok: false, message: 'Entre na sua conta para enviar fotos.' };
  const file = data.get('file');
  if (!(file instanceof File)) return { ok: false, message: 'Escolha uma foto.' };
  if (file.size > UPLOAD_MAX_BYTES) return { ok: false, message: 'Foto grande demais. Use uma de até 3 MB.' };
  const bytes = Buffer.from(await file.arrayBuffer());
  const type = sniff(bytes);
  if (!type) return { ok: false, message: 'Use uma foto JPG, PNG ou WebP.' };
  try {
    const url = await uploadToStorage(g.accountId, bytes, type.mime, type.ext);
    return { ok: true, url, source: 'biblioteca' };
  } catch {
    return { ok: false, message: 'Não deu para enviar a foto. Tente de novo.' };
  }
}

/** A tela usa para dizer, com honestidade, se a IA está ligada. */
export async function aiStatusAction() {
  return { ai: aiEnabled(), storage: Boolean(supabaseAdmin()) };
}
