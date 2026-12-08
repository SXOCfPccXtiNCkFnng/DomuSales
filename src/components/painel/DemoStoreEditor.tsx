'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import StoreWizard, { DEMO_STORAGE_KEY } from './StoreWizard';
import { DEMO_STORES } from '@/lib/demo';
import { initialFromDemo, type StoreInitial } from '@/lib/store/initial';

/** Edição na demonstração: lê a loja de teste do navegador (ou a loja de exemplo fixa). */
export default function DemoStoreEditor({ slug, startStep, prefillLink }: { slug: string; startStep?: number; prefillLink?: string }) {
  const [initial, setInitial] = useState<StoreInitial | null | undefined>(undefined);
  useEffect(() => {
    try {
      const list: (StoreInitial & { createdAt?: number })[] = JSON.parse(localStorage.getItem(DEMO_STORAGE_KEY) || '[]');
      const local = list.find((s) => s.slug === slug);
      if (local) return setInitial({ ...local, whatsapp: local.whatsapp ?? '', highlights: local.highlights ?? [] });
    } catch {
      /* sem armazenamento */
    }
    const demo = DEMO_STORES.find((s) => s.slug === slug);
    setInitial(demo ? initialFromDemo(demo) : null);
  }, [slug]);

  if (initial === undefined) return <p className="text-sm text-slate-500">Carregando a loja…</p>;
  if (initial === null)
    return (
      <div className="panel p-8 text-center">
        <p className="font-display text-lg font-bold text-domu-navy">Loja não encontrada.</p>
        <Link href="/painel/lojas" className="btn-primary mt-4 inline-flex">
          Ver minhas lojas
        </Link>
      </div>
    );
  return <StoreWizard demo initial={initial} startStep={startStep} prefillLink={prefillLink} />;
}
