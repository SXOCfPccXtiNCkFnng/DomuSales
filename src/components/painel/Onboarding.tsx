import Link from 'next/link';
import { ArrowRight, Link2, Palette, Send } from 'lucide-react';
import { PageHeader } from '@/components/painel/ui';

const STEPS = [
  { icon: Palette, title: 'Monte sua loja', text: 'Nome, endereço, produtos e o visual. A IA escreve os textos com você.' },
  { icon: Link2, title: 'Coloque os produtos', text: 'Cole o link de afiliado da Shopee, Mercado Livre e outras, ou cadastre um produto seu.' },
  { icon: Send, title: 'Divulgue o link', text: 'Na bio, no status e nos vídeos. Cada clique e cada venda aparecem aqui.' },
];

/** Primeira vez no painel (conta sem loja): três passos e um botão só. */
export default function Onboarding({ firstName }: { firstName: string }) {
  return (
    <>
      <PageHeader title={`Boas-vindas, ${firstName}`} subtitle="Em poucos minutos sua loja está no ar. Comece por aqui." />
      <section className="panel overflow-hidden">
        <div className="grid gap-px bg-slate-100 md:grid-cols-3">
          {STEPS.map((s, i) => (
            <div key={s.title} className="bg-white p-6">
              <div className="flex items-center gap-3">
                <span className="flex h-9 w-9 items-center justify-center rounded-md bg-domu-blue-soft text-domu-blue">
                  <s.icon className="h-[18px] w-[18px]" aria-hidden />
                </span>
                <span className="text-xs font-semibold uppercase tracking-wide text-slate-400">Passo {i + 1}</span>
              </div>
              <p className="mt-4 font-display text-lg font-bold text-domu-navy">{s.title}</p>
              <p className="mt-1 text-sm leading-relaxed text-slate-500">{s.text}</p>
            </div>
          ))}
        </div>
        <div className="flex flex-col items-start justify-between gap-4 border-t border-slate-100 p-6 sm:flex-row sm:items-center">
          <p className="text-sm text-slate-600">Sem produto em casa? Tudo bem: os produtos das lojas parceiras não precisam de estoque.</p>
          <Link href="/painel/lojas/nova" className="btn-primary shrink-0">
            Criar minha loja <ArrowRight className="h-4 w-4" aria-hidden />
          </Link>
        </div>
      </section>
    </>
  );
}
