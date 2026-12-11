import 'server-only';
import type { Account } from '@/lib/auth/session';
import { supabaseAdmin } from '@/lib/supabase';
import { planById, videoCredits } from '@/lib/plans';
import { videoAiEnabled } from './ai';
import type { VideoStatus, VideoStyle } from './rules';

export const VIDEO_BUCKET = 'videos';
/** Vídeo "criando" há mais que isso morreu no meio (a função tem 5 minutos). */
const STALE_MS = 8 * 60_000;

export type AiVideo = {
  id: string;
  productTitle: string;
  style: VideoStyle;
  duration: number;
  script: string;
  caption: string;
  status: VideoStatus;
  error: string | null;
  url: string | null;
  createdAt: string;
  /** Para "Refazer com ajustes": o produto, o lugar e os detalhes da cena (vazios sem a migração 0017). */
  productId: string | null;
  scene: string;
  direction: string;
};

type Row = {
  id: string;
  product_id: string | null;
  product_title: string;
  style: VideoStyle;
  duration: number;
  script: string;
  caption: string | null;
  status: VideoStatus;
  error: string | null;
  video_path: string | null;
  created_at: string;
  scene?: string | null;
  direction?: string | null;
};

export type VideoState = {
  /** O plano libera vídeos (Essencial e Pro). */
  allowed: boolean;
  /** Banco e chave da IA ligados (sem isso, só a demonstração da tela). */
  enabled: boolean;
  limit: number;
  used: number;
  videos: AiVideo[];
};

/** Começo do mês no horário de Brasília (o limite do plano é por mês). */
export function monthStartBR(now = new Date()) {
  const br = new Date(now.getTime() - 3 * 3_600_000);
  return new Date(Date.UTC(br.getUTCFullYear(), br.getUTCMonth(), 1, 3)).toISOString();
}

/**
 * Créditos gastos no mês: os vídeos prontos e os que estão sendo criados (os que falharam não contam).
 * Vídeo de até 10 s gasta 1 crédito, o de 15 s gasta 2 (videoCredits).
 */
export async function videosUsed(db: NonNullable<ReturnType<typeof supabaseAdmin>>, accountId: string) {
  const { data } = await db
    .from('ai_videos')
    .select('duration')
    .eq('account_id', accountId)
    .neq('status', 'FAILED')
    .gte('created_at', monthStartBR())
    .returns<{ duration: number }[]>();
  return (data ?? []).reduce((s, v) => s + videoCredits(Number(v.duration) || 10), 0);
}

export async function getVideoState(account: Account | null): Promise<VideoState> {
  const db = supabaseAdmin();
  const limit = planById(account?.plan ?? 'PRO').aiVideos;
  const base: VideoState = { allowed: !account || planById(account.plan).aiVideos > 0, enabled: Boolean(db && account && videoAiEnabled()), limit, used: 0, videos: [] };
  if (!db || !account) return base;
  // Os que travaram no meio viram falha (não contam no mês).
  await db
    .from('ai_videos')
    .update({ status: 'FAILED', error: 'A criação parou no meio. Tente de novo.', finished_at: new Date().toISOString() })
    .eq('account_id', account.id)
    .eq('status', 'PROCESSING')
    .lt('created_at', new Date(Date.now() - STALE_MS).toISOString());
  const COLS = 'id, product_id, product_title, style, duration, script, caption, status, error, video_path, created_at';
  const list = (cols: string) => db.from('ai_videos').select(cols).eq('account_id', account.id).order('created_at', { ascending: false }).limit(30).returns<Row[]>();
  // Com a 0017, também o lugar e os detalhes da cena; sem ela, lê do jeito antigo.
  const read = async () => {
    const full = await list(`${COLS}, scene, direction`);
    return full.error ? list(COLS) : full;
  };
  const [{ data: rows, error }, used] = await Promise.all([read(), videosUsed(db, account.id)]);
  if (error) return base; // migração 0016 ainda não rodou
  const paths = (rows ?? []).map((r) => r.video_path).filter((p): p is string => Boolean(p));
  const signed = new Map<string, string>();
  if (paths.length) {
    const { data } = await db.storage.from(VIDEO_BUCKET).createSignedUrls(paths, 3600);
    for (const s of data ?? []) if (s.path && s.signedUrl) signed.set(s.path, s.signedUrl);
  }
  return {
    ...base,
    used,
    videos: (rows ?? []).map((r) => ({
      id: r.id,
      productTitle: r.product_title,
      style: r.style,
      duration: r.duration,
      script: r.script,
      caption: r.caption ?? '',
      status: r.status,
      error: r.error,
      url: r.video_path ? (signed.get(r.video_path) ?? null) : null,
      createdAt: r.created_at,
      productId: r.product_id,
      scene: r.scene ?? 'auto',
      direction: r.direction ?? '',
    })),
  };
}
