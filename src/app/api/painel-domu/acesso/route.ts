import { NextRequest, NextResponse } from 'next/server';
import { isPanelRequest } from '@/lib/painel-domu/client';
import { whatsappAllowed } from '@/lib/painel-domu/access';

export const dynamic = 'force-dynamic';

/** PainelDomu → a conta ainda pode usar atendente e disparos? { allowed, reason? }. */
export async function GET(req: NextRequest) {
  if (!isPanelRequest(req.headers.get('authorization'))) return NextResponse.json({ ok: false }, { status: 401 });
  const account = req.nextUrl.searchParams.get('account') ?? '';
  if (!/^[0-9a-f-]{36}$/i.test(account)) return NextResponse.json({ ok: false, error: 'Conta inválida.' }, { status: 400 });
  const res = await whatsappAllowed(account);
  if (!res.exists) return NextResponse.json({ ok: true, allowed: false, reason: 'conta' });
  return NextResponse.json({ ok: true, allowed: res.allowed, reason: res.reason ?? null });
}
