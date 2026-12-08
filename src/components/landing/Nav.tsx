'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { ArrowRight, Menu, Moon, Sun, X } from 'lucide-react';
import { Logo } from '@/components/brand';

const LINKS = [
  { href: '#como-funciona', label: 'Como funciona' },
  { href: '#como-vender', label: 'Como vender' },
  { href: '#recursos', label: 'Recursos' },
  { href: '#planos', label: 'Planos' },
  { href: '#duvidas', label: 'Dúvidas' },
];

/**
 * Navegação em cápsula flutuante: vidro claro sobre o hero escuro e mais sólida
 * depois de rolar. No celular a cápsula abre um painel com os links.
 */
export default function Nav() {
  const [open, setOpen] = useState(false);
  const [scrolled, setScrolled] = useState(false);
  const [dark, setDark] = useState(false);

  useEffect(() => {
    setDark(document.documentElement.classList.contains('dark'));
  }, []);

  const toggleTheme = () => {
    const next = !dark;
    setDark(next);
    document.documentElement.classList.toggle('dark', next);
    try {
      localStorage.setItem('domu-tema', next ? 'escuro' : 'claro');
    } catch {}
  };

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 24);
    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  useEffect(() => {
    document.body.style.overflow = open ? 'hidden' : '';
    return () => {
      document.body.style.overflow = '';
    };
  }, [open]);

  const solid = scrolled || open;

  return (
    <header className="fixed inset-x-0 top-0 z-50 px-3 pt-3 sm:px-6 sm:pt-4">
      <a href="#conteudo" className="sr-only focus:not-sr-only focus:absolute focus:left-4 focus:top-3 focus:rounded-lg focus:bg-white focus:px-3 focus:py-2 focus:text-sm">
        Pular para o conteúdo
      </a>
      <nav
        aria-label="Principal"
        className={`mx-auto flex h-[60px] max-w-[1180px] items-center justify-between rounded-lg pl-5 pr-2 transition-all duration-500 ${
          solid
            ? 'bg-white/85 shadow-[0_10px_40px_-12px_rgba(5,14,51,.25)] ring-1 ring-slate-900/5 backdrop-blur-xl'
            : 'bg-black/35 ring-1 ring-white/15 backdrop-blur-xl'
        }`}
      >
        <Logo light={!solid} />

        <ul className="hidden items-center gap-1 md:flex">
          {LINKS.map((l) => (
            <li key={l.href}>
              <a
                href={l.href}
                className={`rounded-lg px-4 py-2 text-[14px] font-medium transition-colors duration-200 ${
                  solid ? 'text-slate-600 hover:bg-slate-900/[.05] hover:text-domu-navy' : 'text-white/75 hover:bg-white/10 hover:text-white'
                }`}
              >
                {l.label}
              </a>
            </li>
          ))}
        </ul>

        <div className="hidden items-center gap-1 md:flex">
          <ThemeButton dark={dark} solid={solid} onClick={toggleTheme} />
          <Link
            href="/entrar"
            className={`btn px-4 font-medium ${solid ? 'text-slate-700 hover:text-domu-navy' : 'text-white/85 hover:text-white'}`}
          >
            Entrar
          </Link>
          <Link
            href="/cadastro"
            className={`group btn h-11 gap-3 pl-5 pr-1.5 ${solid ? 'bg-domu-navy text-white hover:bg-domu-navy-2 dark:bg-white dark:text-black dark:hover:bg-white/90' : 'theme-keep bg-white text-black hover:bg-white/90'}`}
          >
            Criar minha loja
            <span
              className={`flex h-8 w-8 items-center justify-center rounded-md transition-transform duration-300 group-hover:translate-x-0.5 ${
                solid ? 'bg-domu-blue' : 'bg-domu-navy text-white'
              }`}
            >
              <ArrowRight className="h-4 w-4" aria-hidden />
            </span>
          </Link>
        </div>

        <div className="flex items-center md:hidden">
        <ThemeButton dark={dark} solid={solid} onClick={toggleTheme} />
        <button
          type="button"
          className={`btn h-11 w-11 px-0 md:hidden ${solid ? 'text-domu-navy' : 'text-white'}`}
          aria-expanded={open}
          aria-controls="menu-celular"
          aria-label={open ? 'Fechar menu' : 'Abrir menu'}
          onClick={() => setOpen((v) => !v)}
        >
          {open ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
        </button>
        </div>
      </nav>

      {open && (
        <div
          id="menu-celular"
          className="mx-auto mt-2 flex max-h-[calc(100dvh-6rem)] max-w-[1180px] flex-col gap-1 overflow-auto rounded-xl bg-white p-3 shadow-lift ring-1 ring-slate-900/5 md:hidden"
        >
          {LINKS.map((l) => (
            <a key={l.href} href={l.href} onClick={() => setOpen(false)} className="rounded-lg px-4 py-3 font-display text-xl font-bold text-domu-navy hover:bg-domu-paper">
              {l.label}
            </a>
          ))}
          <div className="mt-2 grid gap-2">
            <Link href="/cadastro" className="btn-dark h-12 w-full">
              Criar minha loja
            </Link>
            <Link href="/entrar" className="btn-ghost h-12 w-full">
              Entrar
            </Link>
          </div>
        </div>
      )}
    </header>
  );
}

function ThemeButton({ dark, solid, onClick }: { dark: boolean; solid: boolean; onClick: () => void }) {
  return (
    <button
      type="button"
      onClick={onClick}
      aria-label={dark ? 'Usar tema claro' : 'Usar tema escuro'}
      aria-pressed={dark}
      className={`btn h-11 w-11 px-0 ${solid ? 'text-slate-600 hover:bg-slate-900/[.05] hover:text-domu-navy dark:hover:bg-white/10' : 'text-white/80 hover:bg-white/10 hover:text-white'}`}
    >
      {dark ? <Sun className="h-[18px] w-[18px]" aria-hidden /> : <Moon className="h-[18px] w-[18px]" aria-hidden />}
    </button>
  );
}
