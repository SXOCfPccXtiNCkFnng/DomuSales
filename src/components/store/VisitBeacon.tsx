'use client';

import { useEffect } from 'react';

/**
 * Conta uma visita à loja, uma vez por sessão do navegador (abrir várias páginas da
 * mesma loja conta uma vez). Robôs não rodam JavaScript, então não contam.
 */
export default function VisitBeacon({ slug }: { slug: string }) {
  useEffect(() => {
    const key = `ds_visita_${slug}`;
    try {
      if (sessionStorage.getItem(key)) return;
      sessionStorage.setItem(key, '1');
    } catch {
      /* navegação anônima sem sessionStorage: conta mesmo assim */
    }
    const body = JSON.stringify({ slug });
    if (!navigator.sendBeacon?.('/api/visita', new Blob([body], { type: 'application/json' }))) {
      fetch('/api/visita', { method: 'POST', body, headers: { 'content-type': 'application/json' }, keepalive: true }).catch(() => {});
    }
  }, [slug]);
  return null;
}
