'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import {
  BarChart3,
  Flame,
  LayoutDashboard,
  LogOut,
  Menu,
  MessageCircle,
  PanelLeftClose,
  PanelLeftOpen,
  Plug,
  Settings,
  ShieldCheck,
  Sparkles,
  Store,
  X,
  Send,
  Clapperboard,
  Search,
  Rocket,
} from 'lucide-react';
import { logoutAction } from '@/lib/auth/actions';
import { Logo } from '@/components/brand';
import { SIDEBAR_COOKIE } from '@/lib/painel-ui';
import type { Plan } from '@/lib/auth/rules';
import { firstPlanWith, nextPlan, planById, storesLabel, type PlanDef } from '@/lib/plans';

/** `need`: o que o plano precisa ter; sem isso, o item mostra o nome do plano que libera. */
type NavItem = { href: string; label: string; icon: typeof Store; need?: (p: PlanDef) => boolean; badge?: string };

const NAV: NavItem[] = [
  { href: '/painel', label: 'Painel', icon: LayoutDashboard },
  { href: '/painel/comece', label: 'Comece a vender', icon: Rocket },
  { href: '/painel/lojas', label: 'Minhas lojas', icon: Store },
  { href: '/painel/produtos', label: 'Produtos', icon: Flame },
  { href: '/painel/programas', label: 'Programas', icon: Plug },
  { href: '/painel/vendas', label: 'Vendas', icon: BarChart3 },
  { href: '/painel/google', label: 'Loja no Google', icon: Search },
  { href: '/painel/dicas', label: 'Dicas da IA', icon: Sparkles },
  { href: '/painel/atendente', label: 'Atendente IA', icon: MessageCircle, need: (p) => p.whatsapp },
  { href: '/painel/disparos', label: 'Disparos', icon: Send, need: (p) => p.whatsapp },
  { href: '/painel/videos', label: 'Vídeos com IA', icon: Clapperboard, need: (p) => p.aiVideos > 0 },
  { href: '/painel/configuracoes', label: 'Configurações', icon: Settings },
];

/** Só aparece para os e-mails de PLATFORM_ADMIN_EMAILS. */
const INTERNO: NavItem = { href: '/interno', label: 'Interno', icon: ShieldCheck };

type User = { name: string; email: string; plan: Plan };

/*
 * Barra encolhida: fica com 76px (só os ícones) e, com o mouse em cima (ou o foco do teclado
 * dentro dela), abre por cima do conteúdo com os nomes. Tudo em CSS: o grupo "side" é a barra.
 * O que é largo (nomes, cartão do plano, conta) fica recortado pela barra enquanto ela está estreita.
 */
const OPEN = 'group-hover/side:opacity-100 group-has-[:focus-visible]/side:opacity-100';

function LogoutButton({ demo }: { demo: boolean }) {
  const cls = 'flex h-10 w-10 shrink-0 items-center justify-center rounded-md text-slate-400 transition hover:bg-white/10 hover:text-white';
  const label = demo ? 'Sair da demonstração' : 'Sair da conta';
  return demo ? (
    <Link href="/" aria-label={label} className={cls}>
      <LogOut className="h-[18px] w-[18px]" aria-hidden />
    </Link>
  ) : (
    <form action={logoutAction}>
      <button type="submit" aria-label={label} className={cls}>
        <LogOut className="h-[18px] w-[18px]" aria-hidden />
      </button>
    </form>
  );
}

/** Quem está logado e o botão de sair (em modo demonstração, só volta para o site). */
function Account({ user, demo, mini = false }: { user: User; demo: boolean; mini?: boolean }) {
  const initials = user.name
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((w) => w[0]?.toUpperCase())
    .join('');
  return (
    <div
      className={`flex items-center gap-3 rounded-lg py-3 transition-[background-color,padding] duration-200 ${
        mini
          ? 'w-56 shrink-0 px-1 group-has-[:focus-visible]/side:bg-white/5 group-has-[:focus-visible]/side:px-3 group-hover/side:bg-white/5 group-hover/side:px-3'
          : 'bg-white/5 px-3'
      }`}
    >
      <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-md bg-domu-blue text-xs font-bold text-white">{initials}</span>
      <div className={`min-w-0 flex-1 leading-tight ${mini ? `opacity-0 transition-opacity duration-200 ${OPEN}` : ''}`}>
        <p className="truncate text-sm font-semibold text-white">{user.name}</p>
        <p className="truncate text-xs text-slate-400">{user.email}</p>
      </div>
      <LogoutButton demo={demo} />
    </div>
  );
}

export default function Sidebar({ user, demo, initialMini = false, admin = false }: { user: User; demo: boolean; initialMini?: boolean; admin?: boolean }) {
  const pathname = usePathname();
  const [open, setOpen] = useState(false);
  const upgrade = nextPlan(user.plan);
  const [mini, setMini] = useState(initialMini);

  const toggle = () => {
    setMini((v) => {
      const next = !v;
      document.cookie = `${SIDEBAR_COOKIE}=${next ? 'mini' : 'full'}; path=/; max-age=31536000; samesite=lax`;
      return next;
    });
  };

  // Atalho: Ctrl+B (ou Cmd+B) encolhe e abre a barra, fora de campos de texto.
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key.toLowerCase() !== 'b' || !(e.ctrlKey || e.metaKey) || e.altKey || e.shiftKey) return;
      const t = e.target as HTMLElement | null;
      if (t && (t.isContentEditable || /^(INPUT|TEXTAREA|SELECT)$/.test(t.tagName))) return;
      e.preventDefault();
      toggle();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, []);

  /** fade: os nomes aparecem quando a barra encolhida abre com o mouse. */
  const links = (fade: boolean) => (
    <nav className="grid gap-1" aria-label="Painel">
      {(admin ? [...NAV, INTERNO] : NAV).map((item) => {
        // Item que o plano ainda não libera: mostra o nome do plano que libera.
        const n = { ...item, badge: item.need && !item.need(planById(user.plan)) ? firstPlanWith(item.need).name : undefined };
        const active = n.href === '/painel' ? pathname === '/painel' : pathname.startsWith(n.href);
        return (
          <Link
            key={n.href}
            href={n.href}
            onClick={() => setOpen(false)}
            aria-current={active ? 'page' : undefined}
            className={`relative flex min-h-[44px] items-center gap-3 rounded-lg px-[13px] text-sm font-medium transition ${
              active ? 'bg-white/10 text-white' : 'text-slate-400 hover:bg-white/5 hover:text-white'
            }`}
          >
            <n.icon className="h-[18px] w-[18px] shrink-0" aria-hidden />
            <span className={`flex-1 whitespace-nowrap ${fade ? `opacity-0 transition-opacity duration-200 ${OPEN}` : ''}`}>{n.label}</span>
            {n.badge && (
              <span
                className={`rounded-md bg-domu-blue/20 px-1.5 py-0.5 text-[10px] font-semibold text-sky-300 ${fade ? `opacity-0 transition-opacity duration-200 ${OPEN}` : ''}`}
              >
                {n.badge}
              </span>
            )}
            {/* Encolhida, o "Pro" vira um pontinho no canto do ícone. */}
            {fade && n.badge && (
              <span
                className="absolute left-[31px] top-2.5 h-1.5 w-1.5 rounded-sm bg-sky-300 transition-opacity duration-200 group-has-[:focus-visible]/side:opacity-0 group-hover/side:opacity-0"
                aria-hidden
              />
            )}
          </Link>
        );
      })}
    </nav>
  );

  const ToggleIcon = mini ? PanelLeftOpen : PanelLeftClose;
  const toggleLabel = mini ? 'Deixar a barra lateral aberta' : 'Encolher a barra lateral';

  return (
    <>
      {/* data-mini: o conteúdo ao lado (layout) lê este atributo para acompanhar a largura. */}
      <aside
        data-mini={mini ? 'true' : 'false'}
        className={`group/side peer fixed inset-y-0 left-0 z-40 hidden flex-col overflow-hidden bg-domu-navy px-4 py-4 transition-[width,box-shadow] duration-200 ease-out motion-reduce:transition-none md:flex ${
          mini ? 'w-[76px] has-[:focus-visible]:w-64 has-[:focus-visible]:shadow-2xl hover:w-64 hover:shadow-2xl hover:delay-100' : 'w-64'
        }`}
      >
        <div className="flex min-w-56 items-center justify-between py-2 pl-1.5">
          <Logo href="/painel" light textClassName={mini ? `opacity-0 transition-opacity duration-200 ${OPEN}` : ''} />
          <button
            type="button"
            onClick={toggle}
            aria-label={toggleLabel}
            aria-pressed={mini ? false : undefined}
            title={`${toggleLabel} (Ctrl+B)`}
            className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-md text-slate-400 transition hover:bg-white/10 hover:text-white active:scale-95 ${mini ? `opacity-0 ${OPEN}` : ''}`}
          >
            <ToggleIcon className="h-[18px] w-[18px]" aria-hidden />
          </button>
        </div>
        <div className="mt-6 flex-1">{links(mini)}</div>
        {upgrade && (
          <div
            className={`mb-3 w-56 shrink-0 rounded-lg bg-white/5 p-4 text-xs text-slate-300 ${
              mini ? `hidden opacity-0 transition-opacity duration-200 group-has-[:focus-visible]/side:block group-hover/side:block ${OPEN}` : ''
            }`}
          >
            <p className="font-semibold text-white">Plano {planById(user.plan).name}</p>
            <p className="mt-1">
              {upgrade.id === 'PRO'
                ? 'Atendente de IA no WhatsApp e lojas sem limite no Pro.'
                : `Até ${storesLabel(upgrade.stores)}, mais produtos e vídeos com IA no ${upgrade.name}.`}
            </p>
            <Link href="/painel/configuracoes#plano" className="mt-3 inline-flex font-semibold text-sky-300 hover:underline">
              Ver plano {upgrade.name}
            </Link>
          </div>
        )}
        <Account user={user} demo={demo} mini={mini} />
      </aside>

      <header className="sticky top-0 z-40 flex h-14 items-center justify-between border-b border-white/10 bg-domu-navy px-4 md:hidden">
        <Logo href="/painel" light />
        <button
          type="button"
          onClick={() => setOpen((v) => !v)}
          aria-expanded={open}
          aria-label={open ? 'Fechar menu' : 'Abrir menu'}
          className="flex h-11 w-11 items-center justify-center rounded-lg text-white"
        >
          {open ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
        </button>
      </header>
      {open && (
        <div className="fixed inset-x-0 bottom-0 top-14 z-40 flex flex-col bg-domu-navy p-4 md:hidden">
          <div className="flex-1">{links(false)}</div>
          <Account user={user} demo={demo} />
        </div>
      )}
    </>
  );
}
