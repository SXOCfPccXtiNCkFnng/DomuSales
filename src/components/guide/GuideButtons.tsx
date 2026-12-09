'use client';

import { useState } from 'react';
import { Check, Copy, Download } from 'lucide-react';

/** Mensagem pronta com botão de copiar. */
export function CopyBox({ label, text }: { label: string; text: string }) {
  const [copied, setCopied] = useState(false);
  const copy = async () => {
    try {
      await navigator.clipboard.writeText(text);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      setCopied(false);
    }
  };
  return (
    <div className="mt-4 rounded-lg border border-slate-200 bg-slate-50 p-4">
      <div className="flex items-center justify-between gap-3">
        <p className="text-xs font-semibold uppercase tracking-wide text-slate-500">{label}</p>
        <button type="button" onClick={copy} className="btn-ghost h-8 min-h-0 px-3 text-[13px] print:hidden" aria-live="polite">
          {copied ? <Check className="h-3.5 w-3.5 text-emerald-600" aria-hidden /> : <Copy className="h-3.5 w-3.5" aria-hidden />}
          {copied ? 'Copiada' : 'Copiar'}
        </button>
      </div>
      <p className="mt-2 text-[15px] leading-relaxed text-domu-navy">{text}</p>
    </div>
  );
}

/** Baixar em PDF: usa a impressão do navegador ("Salvar como PDF"); o CSS de impressão limpa a página. */
export function PrintButton() {
  return (
    <button type="button" onClick={() => window.print()} className="btn-primary h-10 min-h-0 text-sm print:hidden">
      <Download className="h-4 w-4" aria-hidden /> Baixar em PDF
    </button>
  );
}
