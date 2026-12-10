import { after, NextRequest, NextResponse } from 'next/server';
import { timingSafeEqual } from 'node:crypto';
import { currentAccount } from '@/lib/auth/session';
import { supabaseAdmin } from '@/lib/supabase';
import { exchangeShopeeCode, saveShopeeConnection, SHOPEE_OAUTH_COOKIE, shopeeSellerConfigured } from '@/lib/shopee/seller';
import { syncShopeeSeller } from '@/lib/shopee/seller-sync';
import { SITE_URL } from '@/lib/seo';

export const dynamic = 'force-dynamic';
export const maxDuration = 300;

const same = (a: string, b: string) => a.length === b.length && timingSafeEqual(Buffer.from(a), Buffer.from(b));

/** Volta da autorização da Shopee (?code=&shop_id=&state=): confere o estado, troca o código pelo token e traz os anúncios. */
export async function GET(req: NextRequest) {
  const done = (q: string) => {
    const res = NextResponse.redirect(`${SITE_URL}/painel/produtos?origem=shopee&shopee=${q}`);
    res.cookies.set(SHOPEE_OAUTH_COOKIE, '', { path: '/api/shopee', maxAge: 0 });
    return res;
  };
  const db = supabaseAdmin();
  if (!db || !shopeeSellerConfigured()) return done('sem-app');
  const account = await currentAccount();
  if (!account) return NextResponse.redirect(`${SITE_URL}/entrar?next=/painel/produtos`);

  const sp = req.nextUrl.searchParams;
  const code = sp.get('code') ?? '';
  const shopId = Number(sp.get('shop_id'));
  const state = sp.get('state') ?? '';
  const [savedState = '', accountId = ''] = (req.cookies.get(SHOPEE_OAUTH_COOKIE)?.value ?? '').split('.');
  if (!code) return done('cancelado');
  if (!savedState || !same(state, savedState) || accountId !== account.id) return done('expirou');
  // Conta principal (várias lojas): por enquanto, uma loja por vez.
  if (!Number.isSafeInteger(shopId) || shopId <= 0) return done(sp.get('main_account_id') ? 'principal' : 'erro');

  try {
    const token = await exchangeShopeeCode(code, shopId);
    const saved = await saveShopeeConnection(db, account.id, shopId, token);
    if (!saved.ok) return done(saved.error.includes('outra conta') ? 'outra-conta' : 'erro');
  } catch {
    return done('erro');
  }
  // Primeira carga: anúncios e 90 dias de pedidos, depois da resposta (a tela já abre).
  after(() => syncShopeeSeller(db, account.id, { days: 90 }).then(() => undefined));
  return done('ok');
}
