import { NextResponse } from 'next/server';
import { currentAccount } from '@/lib/auth/session';
import { supabaseAdmin } from '@/lib/supabase';
import { mlSellerConfigured, OAUTH_COOKIE, startAuth } from '@/lib/mercadolivre/seller';
import { SITE_URL } from '@/lib/seo';

export const dynamic = 'force-dynamic';

const back = (q: string) => NextResponse.redirect(`${SITE_URL}/painel/produtos?origem=ml&ml=${q}`);

/** Abre o login oficial do Mercado Livre (botão "Conectar minha loja do ML" em Produtos). */
export async function GET() {
  if (!supabaseAdmin()) return back('demo');
  const account = await currentAccount();
  if (!account) return NextResponse.redirect(`${SITE_URL}/entrar?next=/painel/produtos`);
  if (!mlSellerConfigured()) return back('sem-app');
  const { url, state, verifier } = startAuth();
  const res = NextResponse.redirect(url);
  res.cookies.set(OAUTH_COOKIE, `${state}.${verifier}.${account.id}`, { httpOnly: true, secure: true, sameSite: 'lax', path: '/api/mercadolivre', maxAge: 600 });
  return res;
}
