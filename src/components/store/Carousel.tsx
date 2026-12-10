'use client';

import { Children, useCallback, useEffect, useRef, useState } from 'react';
import { ChevronLeft, ChevronRight } from 'lucide-react';

/**
 * Fileira de produtos que desliza: setas nas laterais (tela grande), pontos embaixo e o dedo no celular.
 * `perView` diz quantos cabem lado a lado em cada tamanho de tela (classes de largura dos itens).
 */
export default function Carousel({ children, label, perView = 'w-[78%] sm:w-[44%] lg:w-[calc((100%-3*1rem)/4)]' }: { children: React.ReactNode; label: string; perView?: string }) {
  const ref = useRef<HTMLDivElement>(null);
  const [page, setPage] = useState(0);
  const [pages, setPages] = useState(1);

  const measure = useCallback(() => {
    const el = ref.current;
    if (!el) return;
    const total = Math.max(1, Math.ceil((el.scrollWidth - 4) / el.clientWidth));
    setPages(total);
    setPage(Math.min(total - 1, Math.round(el.scrollLeft / el.clientWidth)));
  }, []);

  useEffect(() => {
    measure();
    const el = ref.current;
    if (!el) return;
    const ro = new ResizeObserver(measure);
    ro.observe(el);
    return () => ro.disconnect();
  }, [measure]);

  const go = (to: number) => {
    const el = ref.current;
    if (!el) return;
    const next = Math.max(0, Math.min(pages - 1, to));
    el.scrollTo({ left: next * el.clientWidth, behavior: 'smooth' });
  };

  const arrow =
    'absolute top-[38%] z-10 hidden h-10 w-10 -translate-y-1/2 items-center justify-center rounded-lg bg-white text-slate-700 shadow-card transition hover:text-black disabled:opacity-0 xl:flex';

  return (
    <div className="relative" role="region" aria-roledescription="carrossel" aria-label={label}>
      <button type="button" onClick={() => go(page - 1)} disabled={page === 0} aria-label="Anteriores" className={`${arrow} -left-5`}>
        <ChevronLeft className="h-5 w-5" aria-hidden />
      </button>
      <div
        ref={ref}
        onScroll={measure}
        className="-mx-4 flex snap-x snap-mandatory gap-3 overflow-x-auto scroll-px-4 px-4 pb-1 [scrollbar-width:none] sm:-mx-6 sm:scroll-px-6 sm:gap-4 sm:px-6 lg:mx-0 lg:scroll-px-0 lg:px-0 [&::-webkit-scrollbar]:hidden"
      >
        {Children.map(children, (child) => (
          <div className={`shrink-0 snap-start ${perView}`}>{child}</div>
        ))}
      </div>
      <button type="button" onClick={() => go(page + 1)} disabled={page >= pages - 1} aria-label="Próximos" className={`${arrow} -right-5`}>
        <ChevronRight className="h-5 w-5" aria-hidden />
      </button>
      {pages > 1 && (
        <div className="mt-5 flex justify-center gap-2">
          {Array.from({ length: pages }, (_, i) => (
            <button
              key={i}
              type="button"
              onClick={() => go(i)}
              aria-label={`Página ${i + 1} de ${pages}`}
              aria-current={i === page ? 'true' : undefined}
              className="flex h-6 items-center"
            >
              <span className={`block h-1 rounded-sm transition-all ${i === page ? 'w-7 bg-domu-navy' : 'w-5 bg-slate-300 hover:bg-slate-400'}`} />
            </button>
          ))}
        </div>
      )}
    </div>
  );
}
