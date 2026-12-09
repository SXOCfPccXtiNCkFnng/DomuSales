'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { LayoutDashboard, Plug, Stethoscope, Store, Ticket, Users } from 'lucide-react';

const TABS = [
  { href: '/interno', label: 'Visão geral', icon: LayoutDashboard },
  { href: '/interno/contas', label: 'Contas', icon: Users },
  { href: '/interno/lojas', label: 'Lojas', icon: Store },
  { href: '/interno/programas', label: 'Programas', icon: Plug },
  { href: '/interno/cupons', label: 'Cupons', icon: Ticket },
  { href: '/interno/saude', label: 'Saúde do sistema', icon: Stethoscope },
];

export default function InternoNav() {
  const pathname = usePathname();
  return (
    <nav aria-label="Seções do painel interno" className="flex gap-1 overflow-x-auto [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
      {TABS.map((t) => {
        const active = t.href === '/interno' ? pathname === '/interno' : pathname.startsWith(t.href);
        return (
          <Link
            key={t.href}
            href={t.href}
            aria-current={active ? 'page' : undefined}
            className={`flex h-11 shrink-0 items-center gap-2 border-b-2 px-3 text-sm font-semibold transition ${
              active ? 'border-domu-blue text-domu-navy' : 'border-transparent text-slate-500 hover:text-domu-navy'
            }`}
          >
            <t.icon className="h-4 w-4" aria-hidden />
            {t.label}
          </Link>
        );
      })}
    </nav>
  );
}
