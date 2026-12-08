'use client';

import { useEffect, useMemo, useRef, useState } from 'react';
import { formatMetric, longDate, shortDate, type MetricKey } from '@/lib/metrics';

type Point = { date: Date; value: number; previous: number };

const PAD = { top: 16, right: 12, bottom: 28, left: 56 };

/** Escala "bonita" para o eixo: 0 até um número redondo, em 4 passos. */
function niceMax(v: number) {
  if (v <= 0) return 1;
  const step = v / 4;
  const mag = 10 ** Math.floor(Math.log10(step));
  const n = [1, 2, 2.5, 5, 10].find((m) => m * mag >= step)! * mag;
  return n * 4;
}

/**
 * Linha do período escolhido (azul) e do período anterior (cinza tracejado).
 * Passe o mouse ou o dedo para ver o valor de cada dia.
 */
export default function TrendChart({ points, metric }: { points: Point[]; metric: MetricKey }) {
  const wrap = useRef<HTMLDivElement>(null);
  const [width, setWidth] = useState(800);
  const [H, setH] = useState(300);
  const [hover, setHover] = useState<number | null>(null);

  useEffect(() => {
    const el = wrap.current;
    if (!el) return;
    const ro = new ResizeObserver(([e]) => {
      setWidth(Math.max(280, Math.round(e.contentRect.width)));
      setH(Math.max(240, Math.round(e.contentRect.height)));
    });
    ro.observe(el);
    return () => ro.disconnect();
  }, []);

  const { x, y, max, line, prevLine, area, ticks, labels } = useMemo(() => {
    const max = niceMax(Math.max(...points.map((p) => Math.max(p.value, p.previous))));
    const innerW = width - PAD.left - PAD.right;
    const innerH = H - PAD.top - PAD.bottom;
    const x = (i: number) => PAD.left + (points.length === 1 ? innerW / 2 : (i / (points.length - 1)) * innerW);
    const y = (v: number) => PAD.top + innerH - (v / max) * innerH;
    const path = (key: 'value' | 'previous') => points.map((p, i) => `${i ? 'L' : 'M'}${x(i).toFixed(1)},${y(p[key]).toFixed(1)}`).join('');
    const line = path('value');
    const area = `${line}L${x(points.length - 1).toFixed(1)},${y(0)}L${x(0).toFixed(1)},${y(0)}Z`;
    const ticks = [0, 1, 2, 3, 4].map((i) => (max / 4) * i);
    // Datas no eixo: no máximo uma a cada ~90px.
    const every = Math.max(1, Math.ceil(points.length / Math.max(2, Math.floor(innerW / 90))));
    const labels = points.map((p, i) => ({ i, text: shortDate(p.date) })).filter(({ i }) => i % every === 0);
    return { x, y, max, line, prevLine: path('previous'), area, ticks, labels };
  }, [points, width, H]);

  const pick = (clientX: number) => {
    const rect = wrap.current!.getBoundingClientRect();
    const rel = clientX - rect.left;
    const innerW = width - PAD.left - PAD.right;
    const i = Math.round(((rel - PAD.left) / innerW) * (points.length - 1));
    setHover(Math.min(points.length - 1, Math.max(0, i)));
  };

  const h = hover !== null ? points[hover] : null;
  const showDots = points.length <= 31;

  return (
    <div ref={wrap} className="absolute inset-0 select-none">
      <svg
        className="absolute inset-0 block touch-pan-y"
        width={width}
        height={H}
        role="img"
        aria-label={`Gráfico de ${points.length} dias. Máximo do eixo: ${formatMetric(max, metric)}.`}
        onPointerMove={(e) => pick(e.clientX)}
        onPointerDown={(e) => pick(e.clientX)}
        onPointerLeave={() => setHover(null)}
      >
        <defs>
          <linearGradient id="trend-fill" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#0560F0" stopOpacity="0.16" />
            <stop offset="100%" stopColor="#0560F0" stopOpacity="0" />
          </linearGradient>
        </defs>
        {ticks.map((t) => (
          <g key={t}>
            <line x1={PAD.left} x2={width - PAD.right} y1={y(t)} y2={y(t)} stroke="#E8EBF0" strokeDasharray={t ? '3 4' : undefined} />
            <text x={PAD.left - 10} y={y(t)} dy="0.32em" textAnchor="end" className="fill-slate-400 text-[11px] tabular-nums">
              {formatMetric(t, metric, true)}
            </text>
          </g>
        ))}
        {labels.map(({ i, text }) => (
          <text key={i} x={x(i)} y={H - 8} textAnchor="middle" className="fill-slate-400 text-[11px]">
            {text}
          </text>
        ))}
        <path d={prevLine} fill="none" stroke="#A3ACBA" strokeWidth={1.5} strokeDasharray="4 4" />
        <path d={area} fill="url(#trend-fill)" />
        <path d={line} fill="none" stroke="#0560F0" strokeWidth={2} strokeLinejoin="round" strokeLinecap="round" />
        {showDots && points.map((p, i) => <circle key={i} cx={x(i)} cy={y(p.value)} r={3} fill="#fff" stroke="#0560F0" strokeWidth={2} />)}
        {h && hover !== null && (
          <g pointerEvents="none">
            <line x1={x(hover)} x2={x(hover)} y1={PAD.top} y2={H - PAD.bottom} stroke="#0B0C10" strokeOpacity={0.25} />
            <circle cx={x(hover)} cy={y(h.previous)} r={4} fill="#A3ACBA" stroke="#fff" strokeWidth={2} />
            <circle cx={x(hover)} cy={y(h.value)} r={5} fill="#0560F0" stroke="#fff" strokeWidth={2} />
          </g>
        )}
      </svg>
      {h && hover !== null && (
        <div
          className="pointer-events-none absolute top-2 z-10 w-48 rounded-lg bg-domu-navy px-3 py-2.5 text-xs text-white shadow-lg"
          style={{ left: Math.min(Math.max(x(hover) - 96, 0), width - 192) }}
        >
          <p className="font-medium text-white/60 first-letter:uppercase">{longDate(h.date)}</p>
          <p className="mt-1 flex items-center justify-between gap-2">
            <span className="flex items-center gap-1.5">
              <span className="h-2 w-2 rounded-sm bg-domu-blue" /> Este período
            </span>
            <span className="font-semibold tabular-nums">{formatMetric(h.value, metric)}</span>
          </p>
          <p className="mt-0.5 flex items-center justify-between gap-2 text-white/70">
            <span className="flex items-center gap-1.5">
              <span className="h-2 w-2 rounded-sm bg-[#A3ACBA]" /> Anterior
            </span>
            <span className="tabular-nums">{formatMetric(h.previous, metric)}</span>
          </p>
        </div>
      )}
    </div>
  );
}
