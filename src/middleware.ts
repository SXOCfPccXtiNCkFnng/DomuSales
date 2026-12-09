import { NextResponse, type NextRequest } from 'next/server';
import { SESSION_COOKIE } from '@/lib/auth/rules';

/** Cupom vindo de um link de divulgação (?cupom=): fica guardado até a tela de pagamento. */
const COUPON_COOKIE = 'ds_cupom';

function keepCoupon(req: NextRequest, res: NextResponse): NextResponse {
  const code = req.nextUrl.searchParams.get('cupom');
  if (code && /^[A-Za-z0-9_-]{3,30}$/.test(code)) {
    res.cookies.set(COUPON_COOKIE, code.toUpperCase(), { httpOnly: true, sameSite: 'lax', secure: process.env.NODE_ENV === 'production', path: '/', maxAge: 60 * 60 * 24 * 30 });
  }
  return res;
}

/**
 * Porta do painel e da escolha de plano: sem o cookie de sessão, manda para /entrar
 * (e volta depois). A sessão em si é conferida no banco pelo layout / página.
 * Em modo demonstração (Supabase ainda não configurado) essas rotas ficam abertas.
 * Em /cadastro só guarda o cupom do link (sem exigir sessão).
 */
export function middleware(req: NextRequest) {
  if (req.nextUrl.pathname === '/cadastro') return keepCoupon(req, NextResponse.next());
  const configured = Boolean(process.env.NEXT_PUBLIC_SUPABASE_URL && process.env.SUPABASE_SERVICE_ROLE_KEY);
  if (!configured || req.cookies.has(SESSION_COOKIE)) return keepCoupon(req, NextResponse.next());
  const url = req.nextUrl.clone();
  url.pathname = '/entrar';
  url.search = `?next=${encodeURIComponent(req.nextUrl.pathname + req.nextUrl.search)}`;
  return keepCoupon(req, NextResponse.redirect(url));
}

export const config = { matcher: ['/painel/:path*', '/escolher-plano', '/assinatura', '/cadastro'] };
