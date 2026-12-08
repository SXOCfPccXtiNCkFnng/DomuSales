import { NextResponse, type NextRequest } from 'next/server';
import { SESSION_COOKIE } from '@/lib/auth/rules';

/**
 * Porta do painel: sem o cookie de sessão, manda para /entrar (e volta depois).
 * A sessão em si é conferida no banco pelo layout do painel. Em modo demonstração
 * (Supabase ainda não configurado) o painel fica aberto.
 */
export function middleware(req: NextRequest) {
  const configured = Boolean(process.env.NEXT_PUBLIC_SUPABASE_URL && process.env.SUPABASE_SERVICE_ROLE_KEY);
  if (!configured || req.cookies.has(SESSION_COOKIE)) return NextResponse.next();
  const url = req.nextUrl.clone();
  url.pathname = '/entrar';
  url.search = `?next=${encodeURIComponent(req.nextUrl.pathname + req.nextUrl.search)}`;
  return NextResponse.redirect(url);
}

export const config = { matcher: ['/painel/:path*'] };
