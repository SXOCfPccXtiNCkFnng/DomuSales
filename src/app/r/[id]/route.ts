import { after, NextRequest, NextResponse } from 'next/server';
import { DEMO_PRODUCTS } from '@/lib/demo';
import { getProductTarget } from '@/lib/store/queries';
import { supabaseAdmin } from '@/lib/supabase';
import { CLICK_SOURCES, isCountable } from '@/lib/track';
import { isOwnerViewing } from '@/lib/track-owner';

/**
 * Link curto de cada produto: manda para o link de afiliado e conta o clique
 * (product_clicks), com a loja (?l=) e o lugar do clique (?o=). Robôs não contam.
 */
export async function GET(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const home = new URL('/', req.url).toString();
  const real = await getProductTarget(id);
  if (real && /^https?:\/\//i.test(real)) {
    const db = supabaseAdmin();
    if (db && isCountable(req.headers)) {
      const slug = (req.nextUrl.searchParams.get('l') ?? '').slice(0, 60);
      const o = req.nextUrl.searchParams.get('o') ?? '';
      const source = (CLICK_SOURCES as readonly string[]).includes(o) ? o : 'direto';
      // Grava depois de responder: o redirecionamento não espera o banco.
      after(async () => {
        if (await isOwnerViewing(db, { productId: id, storeSlug: slug || undefined })) return;
        await db.rpc('register_click', { p_product: id, p_store_slug: slug, p_source: source });
      });
    }
    return out(real);
  }
  const product = DEMO_PRODUCTS.find((p) => p.id === id);
  const target = product && product.url !== '#' ? product.url : home;
  return out(target);
}

/** Redireciona sem o Google indexar o link de saída (e sem guardar em cache: cada clique conta). */
function out(url: string) {
  const res = NextResponse.redirect(url, 302);
  res.headers.set('X-Robots-Tag', 'noindex, nofollow');
  res.headers.set('Cache-Control', 'no-store');
  return res;
}
