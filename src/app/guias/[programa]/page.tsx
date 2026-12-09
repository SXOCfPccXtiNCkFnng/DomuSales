import type { Metadata } from 'next';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import { ArrowLeft, ExternalLink } from 'lucide-react';
import { Logo, ChannelIcon } from '@/components/brand';
import { CopyBox, PrintButton } from '@/components/guide/GuideButtons';
import { GUIDES, guideBySlug } from '@/lib/guides';

type Props = { params: Promise<{ programa: string }> };

export function generateStaticParams() {
  return GUIDES.map((g) => ({ programa: g.slug }));
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const guide = guideBySlug((await params).programa);
  if (!guide) return {};
  return { title: `${guide.title} · Domu Sales`, description: guide.intro };
}

/** Guia "Como conectar" de um programa: lê na tela ou baixa em PDF (impressão do navegador). */
export default async function GuidePage({ params }: Props) {
  const guide = guideBySlug((await params).programa);
  if (!guide) notFound();

  return (
    <div className="min-h-screen bg-white">
      <header className="border-b border-slate-100 print:border-0">
        <div className="mx-auto flex max-w-3xl items-center justify-between gap-4 px-5 py-4">
          <Logo href="/painel/programas" />
          <Link href="/painel/programas" className="inline-flex items-center gap-1.5 text-sm font-medium text-slate-600 hover:text-domu-navy print:hidden">
            <ArrowLeft className="h-4 w-4" aria-hidden /> Voltar para Programas
          </Link>
        </div>
      </header>

      <main className="mx-auto max-w-3xl px-5 pb-24 pt-10 print:pb-0 print:pt-4">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div className="flex items-center gap-4">
            <ChannelIcon channel={guide.channel} size={52} className="!rounded-lg" />
            <div>
              <p className="text-xs font-semibold uppercase tracking-wide text-slate-400">Guia passo a passo</p>
              <h1 className="mt-1 font-display text-3xl font-extrabold tracking-tight text-domu-navy sm:text-4xl">{guide.title}</h1>
            </div>
          </div>
          <PrintButton />
        </div>
        <p className="mt-6 text-lg leading-relaxed text-slate-600">{guide.intro}</p>
        <p className="mt-4 rounded-lg bg-slate-50 px-4 py-3 text-sm text-slate-600">
          <strong className="text-domu-navy">Quanto tempo leva:</strong> {guide.time}
        </p>

        <ol className="mt-10 grid gap-10">
          {guide.steps.map((step, i) => (
            <li key={step.title} className="flex gap-4 break-inside-avoid">
              <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-md bg-domu-blue text-sm font-bold text-white print:border print:border-domu-blue print:bg-white print:text-domu-blue">
                {i + 1}
              </span>
              <div className="min-w-0 flex-1">
                <h2 className="font-display text-xl font-bold text-domu-navy">{step.title}</h2>
                <div className="mt-2 grid gap-2 text-[15px] leading-relaxed text-slate-600">
                  {step.body.map((b, j) =>
                    Array.isArray(b) ? (
                      <ul key={j} className="grid list-disc gap-1 pl-5">
                        {b.map((item) => (
                          <li key={item}>{item}</li>
                        ))}
                      </ul>
                    ) : (
                      <p key={j}>{b}</p>
                    ),
                  )}
                </div>
                {step.copy && <CopyBox label={step.copy.label} text={step.copy.text} />}
                {step.link && (
                  <a
                    href={step.link.href}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="mt-3 inline-flex items-center gap-1.5 text-sm font-semibold text-domu-blue hover:underline"
                  >
                    {step.link.label} <ExternalLink className="h-3.5 w-3.5 print:hidden" aria-hidden />
                    <span className="hidden font-normal text-slate-500 print:inline">({step.link.href})</span>
                  </a>
                )}
                {step.tip && <p className="mt-3 border-l-2 border-domu-blue pl-3 text-sm text-slate-500">{step.tip}</p>}
              </div>
            </li>
          ))}
        </ol>

        <section className="mt-12 rounded-xl bg-slate-50 p-6 break-inside-avoid">
          <h2 className="font-display text-xl font-bold text-domu-navy">
            Depois de conectar, <span className="font-serif font-normal italic text-domu-blue">tudo é sozinho</span>
          </h2>
          <ul className="mt-3 grid list-disc gap-1.5 pl-5 text-[15px] leading-relaxed text-slate-600">
            {guide.after.map((a) => (
              <li key={a}>{a}</li>
            ))}
          </ul>
        </section>

        <p className="mt-10 text-sm text-slate-500">
          Travou em algum passo? Escreva para{' '}
          <a href="mailto:contato@domutech.digital" className="font-medium text-domu-blue hover:underline">
            contato@domutech.digital
          </a>
          . Guia atualizado em {guide.updated}.
        </p>
      </main>
    </div>
  );
}
