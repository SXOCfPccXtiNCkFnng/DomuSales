import { NextRequest, NextResponse } from 'next/server';
import { supabaseAdmin } from '@/lib/supabase';
import { isCountable } from '@/lib/track';
import { isOwnerViewing } from '@/lib/track-owner';

/** Soma uma visita à loja (chamado pela própria página da loja, uma vez por sessão). */
export async function POST(req: NextRequest) {
  const db = supabaseAdmin();
  if (!db || !isCountable(req.headers)) return new NextResponse(null, { status: 204 });
  // Só aceita chamadas da própria Domu Sales.
  const origin = req.headers.get('origin');
  if (origin && origin !== req.nextUrl.origin) return new NextResponse(null, { status: 204 });
  let slug = '';
  try {
    slug = String(JSON.parse(await req.text())?.slug ?? '');
  } catch {
    return new NextResponse(null, { status: 400 });
  }
  if (!/^[a-z0-9]+(-[a-z0-9]+)*$/.test(slug) || slug.length > 60) return new NextResponse(null, { status: 400 });
  // O dono abrindo a própria loja não conta.
  if (await isOwnerViewing(db, { storeSlug: slug })) return new NextResponse(null, { status: 204 });
  await db.rpc('count_store_visit', { p_slug: slug });
  return new NextResponse(null, { status: 204 });
}
