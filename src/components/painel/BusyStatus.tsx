'use client';

import { useEffect, useState } from 'react';

/**
 * Andamento de uma espera (IA escrevendo, loja sendo criada): barra que avança sozinha até perto do fim
 * e uma frase que muda conforme o tempo passa, para não parecer que travou.
 * A barra não sabe o progresso real: ela segue o tempo esperado e para em 92% até a resposta chegar.
 */
export function BusyStatus({
  messages,
  expected = 12,
  className = '',
  startedAt,
  dark = false,
}: {
  messages: string[];
  expected?: number;
  className?: string;
  /** Quando a espera começou (ms), se foi antes de a tela abrir (ex.: vídeo criando no servidor). */
  startedAt?: number;
  dark?: boolean;
}) {
  const [t, setT] = useState(0);
  useEffect(() => {
    const start = startedAt ?? Date.now();
    const tick = () => setT(Math.max(0, (Date.now() - start) / 1000));
    tick();
    const id = setInterval(tick, 250);
    return () => clearInterval(id);
  }, [startedAt]);
  const pct = Math.min(92, 92 * (1 - Math.exp(-t / (expected / 2))));
  const i = Math.min(messages.length - 1, Math.floor((t / expected) * messages.length));
  const slow = t > expected * 1.6;
  return (
    <div role="status" aria-live="polite" className={`rounded-lg px-4 py-3 ${dark ? 'bg-white/10' : 'bg-domu-blue-soft/60'} ${className}`}>
      <div className="flex items-center justify-between gap-3 text-[13px]">
        <span className={`font-semibold ${dark ? 'text-white' : 'text-domu-navy'}`}>{slow ? 'Quase lá, só mais um pouquinho…' : messages[i]}</span>
        <span className={`tabular-nums ${dark ? 'text-white/60' : 'text-slate-500'}`}>{Math.round(pct)}%</span>
      </div>
      <div className={`mt-2 h-1.5 overflow-hidden rounded-sm ${dark ? 'bg-white/15' : 'bg-white'}`}>
        <div className="h-full rounded-sm bg-domu-blue transition-[width] duration-300 ease-out" style={{ width: `${pct}%` }} />
      </div>
    </div>
  );
}
