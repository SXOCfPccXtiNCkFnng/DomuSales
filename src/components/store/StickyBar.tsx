'use client';

import { useEffect, useRef, useState } from 'react';

/** Primeiro ancestral que rola (a prévia da criação de loja rola dentro de uma janela, não na página). */
function scrollParent(el: HTMLElement | null): HTMLElement | Window {
  for (let n = el?.parentElement; n; n = n.parentElement) {
    const o = getComputedStyle(n).overflowY;
    if ((o === 'auto' || o === 'scroll') && n.scrollHeight > n.clientHeight) return n;
  }
  return window;
}

/**
 * Topo fixo da loja: transparente no começo da página e vidro fosco (translúcido com desfoque)
 * depois que a pessoa rola, para os produtos passarem por trás sem atrapalhar a leitura.
 */
export default function StickyBar({ children, className = '' }: { children: React.ReactNode; className?: string }) {
  const ref = useRef<HTMLDivElement>(null);
  const [scrolled, setScrolled] = useState(false);
  useEffect(() => {
    const target = scrollParent(ref.current);
    const read = () => setScrolled((target instanceof Window ? window.scrollY : target.scrollTop) > 8);
    read();
    target.addEventListener('scroll', read, { passive: true });
    return () => target.removeEventListener('scroll', read);
  }, []);
  return (
    <div
      ref={ref}
      data-scrolled={scrolled}
      className={`group/bar sticky top-0 z-30 transition-[background-color,box-shadow,backdrop-filter] duration-300 data-[scrolled=true]:bg-white/65 data-[scrolled=true]:shadow-[0_1px_0_rgb(15_23_42/0.06),0_8px_24px_-12px_rgb(15_23_42/0.18)] data-[scrolled=true]:backdrop-blur-xl data-[scrolled=true]:backdrop-saturate-150 ${className}`}
    >
      {children}
    </div>
  );
}
