import { after, NextRequest, NextResponse } from 'next/server';
import { revalidatePath } from 'next/cache';
import { currentAccount } from '@/lib/auth/session';
import { supabaseAdmin } from '@/lib/supabase';
import { billingAccess } from '@/lib/billing/access';
import { planById, videoCredits } from '@/lib/plans';
import { fetchImage } from '@/lib/links/fetch-page';
import { generateVideo, VideoAiError, videoAiEnabled, videoPrompt } from '@/lib/video/ai';
import { VIDEO_BUCKET, videosUsed } from '@/lib/video/queries';
import { CAPTION_MAX, countWords, DIRECTION_MAX, isVideoDuration, isVideoScene, isVideoStyle, PHOTO_MAX_BYTES, SCRIPT_MAX, wordsFor } from '@/lib/video/rules';

export const dynamic = 'force-dynamic';
// A IA leva de segundos a alguns minutos; o vídeo é criado depois da resposta (after).
export const maxDuration = 300;

const fail = (error: string, status = 400) => NextResponse.json({ ok: false, error }, { status });

async function photo(f: FormDataEntryValue | null): Promise<{ data: string; mime: string } | null | 'grande'> {
  if (!(f instanceof File) || f.size === 0) return null;
  if (!/^image\/(jpeg|png|webp)$/.test(f.type)) return null;
  if (f.size > PHOTO_MAX_BYTES) return 'grande';
  return { data: Buffer.from(await f.arrayBuffer()).toString('base64'), mime: f.type };
}

/** "Criar vídeo": confere plano, limite e fotos, grava o pedido e cria o vídeo em segundo plano. */
export async function POST(req: NextRequest) {
  const db = supabaseAdmin();
  if (!db) return fail('Na demonstração o vídeo não é criado de verdade.');
  const account = await currentAccount();
  if (!account) return fail('Sua sessão terminou. Entre de novo.', 401);
  if (planById(account.plan).aiVideos === 0) return fail('Os vídeos com IA começam no plano Essencial.', 403);
  if (!(await billingAccess(account)).ok) return fail('Sua assinatura está pendente. Regularize em Assinatura para criar vídeos.', 403);
  if (!videoAiEnabled()) return fail('A criação de vídeos ainda não está ligada. Avisamos quando estiver.');

  const form = await req.formData().catch(() => null);
  if (!form) return fail('Não deu para ler o pedido. Tente de novo.');
  const style = String(form.get('style') ?? '');
  const duration = Number(form.get('duration'));
  const script = String(form.get('script') ?? '')
    .replace(/["“”]/g, '')
    .replace(/\s+/g, ' ')
    .trim();
  const caption = String(form.get('caption') ?? '')
    .trim()
    .slice(0, CAPTION_MAX);
  const sceneRaw = String(form.get('scene') ?? 'auto');
  const scene = isVideoScene(sceneRaw) ? sceneRaw : 'auto';
  const direction = String(form.get('direction') ?? '')
    .replace(/\s+/g, ' ')
    .trim()
    .slice(0, DIRECTION_MAX);
  if (!isVideoStyle(style) || !isVideoDuration(duration)) return fail('Escolha o tipo e a duração do vídeo.');
  if (style === 'custom' && direction.length < 10) return fail('No "Do meu jeito", descreva a cena: onde você está e o que faz com o produto.');
  if (form.get('consent') !== '1') return fail('Confirme que a foto é sua (ou que você tem autorização) e que a pessoa tem 18 anos ou mais.');
  if (!script) return fail('Escreva o que você vai falar no vídeo (ou peça para a IA escrever).');
  if (script.length > SCRIPT_MAX || countWords(script) > wordsFor(duration) + 6)
    return fail(`Texto longo demais para ${duration} segundos. Use até ${wordsFor(duration)} palavras.`);

  const person = await photo(form.get('person'));
  if (person === 'grande') return fail('A sua foto ficou grande demais. Tente outra.');
  if (!person) return fail('Envie uma foto sua (JPG, PNG ou WebP).');

  const { data: product } = await db
    .from('products')
    .select('id, title, image_url')
    .eq('account_id', account.id)
    .eq('id', String(form.get('productId') ?? ''))
    .maybeSingle<{ id: string; title: string; image_url: string | null }>();
  if (!product) return fail('Escolha um produto.');
  let productPhoto = await photo(form.get('product'));
  if (productPhoto === 'grande') return fail('A foto do produto ficou grande demais. Tente outra.');
  if (!productPhoto && product.image_url) {
    const img = await fetchImage(product.image_url);
    if (img) productPhoto = { data: img.bytes.toString('base64'), mime: img.mime };
  }
  if (!productPhoto) return fail('Não deu para pegar a foto desse produto. Envie uma foto dele.');

  // Limite do mês e um vídeo por vez.
  const plan = planById(account.plan);
  const used = await videosUsed(db, account.id);
  if (used + videoCredits(duration) > plan.aiVideos)
    return fail(
      used >= plan.aiVideos
        ? `Você já usou os ${plan.aiVideos} créditos de vídeo do mês. No começo do mês que vem libera de novo.`
        : `Resta ${plan.aiVideos - used} crédito neste mês, e o vídeo de 15 s usa 2. Escolha 8 ou 10 segundos.`,
    );
  const { count: running } = await db
    .from('ai_videos')
    .select('id', { count: 'exact', head: true })
    .eq('account_id', account.id)
    .eq('status', 'PROCESSING')
    .gte('created_at', new Date(Date.now() - 8 * 60_000).toISOString());
  if ((running ?? 0) > 0) return fail('Já tem um vídeo sendo criado. Espere ele ficar pronto.');

  const base = { account_id: account.id, product_id: product.id, product_title: product.title.slice(0, 300), style, duration, script, caption: caption || null };
  const insert = (values: Record<string, unknown>) => db.from('ai_videos').insert(values).select('id').single<{ id: string }>();
  // Com a 0017 guarda o lugar e os detalhes da cena (para refazer); sem ela, grava do jeito antigo.
  let { data: row, error } = await insert({ ...base, scene, direction: direction || null });
  if (error) ({ data: row, error } = await insert(base));
  if (error || !row) return fail('Não deu para começar o vídeo. Tente de novo.', 500);

  const accountId = account.id;
  const finish = (patch: Record<string, unknown>) =>
    db
      .from('ai_videos')
      .update({ ...patch, finished_at: new Date().toISOString() })
      .eq('id', row.id)
      .eq('account_id', accountId);
  after(async () => {
    try {
      const mp4 = await generateVideo({ prompt: videoPrompt(style, script, product.title, scene, direction), person, product: productPhoto, duration });
      const path = `${accountId}/${row.id}.mp4`;
      const { error: upErr } = await db.storage.from(VIDEO_BUCKET).upload(path, mp4, { contentType: 'video/mp4', upsert: true });
      if (upErr) throw new VideoAiError('O vídeo ficou pronto, mas não deu para guardar. Tente de novo.');
      await finish({ status: 'DONE', video_path: path, error: null });
    } catch (e) {
      await finish({ status: 'FAILED', error: (e instanceof VideoAiError ? e.message : 'A IA não conseguiu criar o vídeo agora. Tente de novo.').slice(0, 300) });
    }
    revalidatePath('/painel/videos');
  });
  return NextResponse.json({ ok: true, id: row.id });
}
