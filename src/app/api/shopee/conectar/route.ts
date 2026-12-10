import { NextResponse } from 'next/server';
import { currentAccount } from '@/lib/auth/session';
import { supabaseAdmin } from '@/lib/supabase';
import { SHOPEE_OAUTH_COOKIE, shopeeSellerConfigured, startShopeeAuth } from '@/lib/shopee/seller';
import { SITE_URL } from '@/lib/seo';

export const dynamic = 'force-dynamic';

const back = (q: string) => NextResponse.redirect(`${SITE_URL}/painel/produtos?origem=shopee&shopee=${q}`);

/** Abre a autorização oficial da Shopee (botão "Conectar minha loja da Shopee" em Produtos). */
export async function GET() {
  if (!supabaseAdmin()) return back('demo');
  const account = await currentAccount();
  if (!account) return NextResponse.redirect(`${SITE_URL}/entrar?next=/painel/produtos`);
  if (!shopeeSellerConfigured()) return back('sem-app');
  const { url, state } = startShopeeAuth();
  const res = NextResponse.redirect(url);
  res.cookies.set(SHOPEE_OAUTH_COOKIE, `${state}.${account.id}`, { httpOnly: true, secure: true, sameSite: 'lax', path: '/api/shopee', maxAge: 600 });
  return res;
}
