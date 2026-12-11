'use server';

import { planById } from '@/lib/plans';
import { revalidatePath } from 'next/cache';
import { supabaseAdmin } from '@/lib/supabase';
import { currentAccount } from '@/lib/auth/session';
import { writeScript } from './ai';
import { isVideoDuration, isVideoStyle, NOTES_MAX, type VideoDuration, type VideoStyle } from './rules';
import { VIDEO_BUCKET } from './queries';

export type ScriptResult = { ok: true; script: string; caption: string; source: 'ia' | 'modelo' } | { ok: false; error: string };

/** Limite simples de roteiros por conta e dia (na memória, como os textos da loja). */
const scriptUse = new Map<string, { day: string; n: number }>();
const SCRIPTS_PER_DAY = 40;

/** "Escrever com IA": roteiro do que a pessoa fala e a legenda do post. */
export async function writeVideoScriptAction(input: { productId: string; style: VideoStyle; duration: VideoDuration; notes?: string }): Promise<ScriptResult> {
  if (!isVideoStyle(input?.style) || !isVideoDuration(input?.duration)) return { ok: false, error: 'Escolha o tipo e a duração do vídeo.' };
  const db = supabaseAdmin();
  const account = await currentAccount();
  let title = '';
  let storeName = 'minha loja';
  let own = false;
  if (db && account) {
    if (planById(account.plan).aiVideos === 0) return { ok: false, error: 'Os vídeos com IA começam no plano Essencial.' };
    const day = new Date().toISOString().slice(0, 10);
    const u = scriptUse.get(account.id);
    const n = u?.day === day ? u.n : 0;
    if (n >= SCRIPTS_PER_DAY) return { ok: false, error: 'Você chegou ao limite de roteiros de hoje. Escreva à mão ou volte amanhã.' };
    scriptUse.set(account.id, { day, n: n + 1 });
    const { data: p } = await db
      .from('products')
      .select('title, channel, store_products(stores(name))')
      .eq('account_id', account.id)
      .eq('id', input.productId)
      .maybeSingle<{ title: string; channel: string; store_products: { stores: { name: string } | null }[] }>();
    if (!p) return { ok: false, error: 'Escolha um produto.' };
    title = p.title;
    own = p.channel === 'ESTOQUE_PROPRIO';
    storeName = p.store_products?.find((s) => s.stores)?.stores?.name ?? storeName;
  } else {
    // Demonstração: produto de exemplo.
    const { DEMO_PRODUCTS } = await import('@/lib/demo');
    const p = DEMO_PRODUCTS.find((x) => x.id === input.productId) ?? DEMO_PRODUCTS[0];
    title = p.title;
    storeName = 'Achadinhos da Ana';
  }
  const r = await writeScript({ productTitle: title, storeName, style: input.style, duration: input.duration, notes: String(input.notes ?? '').slice(0, NOTES_MAX), own });
  return { ok: true, ...r };
}

/** Apaga o vídeo (e o arquivo). */
export async function deleteVideoAction(id: string): Promise<{ ok: boolean; error?: string }> {
  const db = supabaseAdmin();
  const account = await currentAccount();
  if (!db || !account) return { ok: false, error: 'Na demonstração não há vídeos salvos.' };
  const { data } = await db.from('ai_videos').select('video_path, status').eq('account_id', account.id).eq('id', id).maybeSingle<{ video_path: string | null; status: string }>();
  if (!data) return { ok: false, error: 'Vídeo não encontrado.' };
  if (data.status === 'PROCESSING') return { ok: false, error: 'Espere o vídeo ficar pronto para apagar.' };
  if (data.video_path) await db.storage.from(VIDEO_BUCKET).remove([data.video_path]);
  await db.from('ai_videos').delete().eq('account_id', account.id).eq('id', id);
  revalidatePath('/painel/videos');
  return { ok: true };
}
