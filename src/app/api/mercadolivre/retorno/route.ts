import { after, NextRequest, NextResponse } from 'next/server';
import { timingSafeEqual } from 'node:crypto';
import { currentAccount } from '@/lib/auth/session';
import { supabaseAdmin } from '@/lib/supabase';
import { exchangeCode, mlSellerConfigured, OAUTH_COOKIE, saveConnection } from '@/lib/mercadolivre/seller';
import { syncMlSeller } from '@/lib/mercadolivre/sync';
import { SITE_URL } from '@/lib/seo';

export const dynamic = 'force-dynamic';
export const maxDuration = 300;

const same = (a: string, b: string) => a.length === b.length && timingSafeEqual(Buffer.from(a), Buffer.from(b));

/** Volta do login do Mercado Livre: confere o estado, troca o código pelo token e traz os anúncios. */
export async function GET(req: NextRequest) {
  const done = (q: string) => {
    const res = NextResponse.redirect(`${SITE_URL}/painel/produtos?origem=ml&ml=${q}`);
    res.cookies.set(OAUTH_COOKIE, '', { path: '/api/mercadolivre', maxAge: 0 });
    return res;
  };
  const db = supabaseAdmin();
  if (!db || !mlSellerConfigured()) return done('sem-app');
  const account = await currentAccount();
  if (!account) return NextResponse.redirect(`${SITE_URL}/entrar?next=/painel/produtos`);

  const code = req.nextUrl.searchParams.get('code') ?? '';
  const state = req.nextUrl.searchParams.get('state') ?? '';
  const [savedState = '', verifier = '', accountId = ''] = (req.cookies.get(OAUTH_COOKIE)?.value ?? '').split('.');
  if (!code) return done('cancelado');
  if (!savedState || !same(state, savedState) || accountId !== account.id) return done('expirou');

  try {
    const token = await exchangeCode(code, verifier);
    const saved = await saveConnection(db, account.id, token);
    if (!saved.ok) return done(saved.error.includes('outra conta') ? 'outra-conta' : 'erro');
  } catch {
    return done('erro');
  }
  // Primeira carga: anúncios e 90 dias de pedidos, depois da resposta (a tela já abre).
  after(() => syncMlSeller(db, account.id, { days: 90 }).then(() => undefined));
  return done('ok');
}
