import { NextRequest, NextResponse } from 'next/server';
import { measureStore } from '@/lib/google/measure';

// O teste do Google leva de 30 s a 1 min (celular e computador ao mesmo tempo).
export const maxDuration = 90;
export const dynamic = 'force-dynamic';

/** Mede a nota do Google de uma loja da conta logada. Corpo: { slug }. */
export async function POST(req: NextRequest) {
  const origin = req.headers.get('origin');
  if (origin && origin !== req.nextUrl.origin) return NextResponse.json({ ok: false, error: 'Origem não permitida.' }, { status: 403 });
  let slug = '';
  try {
    slug = String((await req.json())?.slug ?? '');
  } catch {
    return NextResponse.json({ ok: false, error: 'Pedido inválido.' }, { status: 400 });
  }
  if (!/^[a-z0-9]+(-[a-z0-9]+)*$/.test(slug) || slug.length > 60) return NextResponse.json({ ok: false, error: 'Loja não encontrada.' }, { status: 400 });
  return NextResponse.json(await measureStore(slug));
}
