import { NextResponse, type NextRequest } from 'next/server';
import { SESSION_COOKIE } from '@/lib/auth/rules';

/**
 * Porta do painel e da escolha de plano: sem o cookie de sessão, manda para /entrar
 * (e volta depois). A sessão em si é conferida no banco pelo layout / página.
 * Em modo demonstração (Supabase ainda não configurado) essas rotas ficam abertas.
 */
export function middleware(req: NextRequest) {
  const configured = Boolean(process.env.NEXT_PUBLIC_SUPABASE_URL && process.env.SUPABASE_SERVICE_ROLE_KEY);
  if (!configured || req.cookies.has(SESSION_COOKIE)) return NextResponse.next();
  const url = req.nextUrl.clone();
  url.pathname = '/entrar';
  url.search = `?next=${encodeURIComponent(req.nextUrl.pathname + req.nextUrl.search)}`;
  return NextResponse.redirect(url);
}

export const config = { matcher: ['/painel/:path*', '/escolher-plano', '/assinatura'] };
