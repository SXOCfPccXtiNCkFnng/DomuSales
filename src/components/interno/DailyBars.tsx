'use client';

import { useState } from 'react';

/**
 * Barras diárias de uma série só (sem legenda: o título já diz o que é). Passar o mouse ou o
 * foco do teclado numa barra mostra o dia e o valor.
 */
export default function DailyBars({ title, data, money = false }: { title: string; data: { day: string; value: number }[]; money?: boolean }) {
  const [hover, setHover] = useState<number | null>(null);
  const max = Math.max(1, ...data.map((d) => d.value));
  const total = data.reduce((s, d) => s + d.value, 0);
  const fmt = (n: number) =>
    money
      ? n.toLocaleString('pt-BR', {
          style: 'currency',
          currency: 'BRL',
          maximumFractionDigits: 0,
        })
      : n.toLocaleString('pt-BR');
  const dayLabel = (iso: string) => {
    const [, m, d] = iso.split('-');
    return `${d}/${m}`;
  };
  const shown = hover !== null ? data[hover] : null;
  const W = 300;
  const H = 96;
  const gap = 2;
  const bw = data.length ? (W - gap * (data.length - 1)) / data.length : 0;

  return (
    <div className="panel p-5">
      <div className="flex items-baseline justify-between gap-3">
        <h3 className="text-sm font-semibold text-slate-600">{title}</h3>
        <p className="text-xs tabular-nums text-slate-500" aria-live="polite">
          {shown ? (
            <>
              {dayLabel(shown.day)}: <strong className="font-semibold text-domu-navy">{fmt(shown.value)}</strong>
            </>
          ) : (
            `${data.length} dias`
          )}
        </p>
      </div>
      <p className="mt-1 font-display text-2xl font-extrabold tabular-nums text-domu-navy">{fmt(total)}</p>
      <svg viewBox={`0 0 ${W} ${H}`} className="mt-3 h-24 w-full" preserveAspectRatio="none" role="img" aria-label={`${title}: ${fmt(total)} em ${data.length} dias`}>
        <line x1="0" x2={W} y1={H - 0.5} y2={H - 0.5} stroke="#E2E8F0" strokeWidth="1" vectorEffect="non-scaling-stroke" />
        {data.map((d, i) => {
          const h = d.value > 0 ? Math.max(3, (d.value / max) * (H - 4)) : 0;
          const x = i * (bw + gap);
          return (
            <g key={d.day} onMouseEnter={() => setHover(i)} onMouseLeave={() => setHover(null)}>
              {/* Área de toque maior que a barra. */}
              <rect x={x} y="0" width={bw + gap} height={H} fill="transparent" />
              {h > 0 && <rect x={x} y={H - h} width={bw} height={h} rx="1.5" fill={hover === i ? '#0B0C10' : '#0560F0'} />}
            </g>
          );
        })}
      </svg>
      <div className="mt-1.5 flex justify-between text-[11px] text-slate-400">
        <span>{data[0] ? dayLabel(data[0].day) : ''}</span>
        <span>hoje</span>
      </div>
    </div>
  );
}
