import Link from 'next/link';
import { Logo } from '@/components/brand';

/**
 * Contato para assuntos de conta e privacidade (confirmado pelo Alan, dez/2026).
 * Os textos de termos e privacidade ainda pedem revisão de um advogado antes de escalar.
 */
export const LEGAL_CONTACT = 'contato@domutech.digital';
export const LEGAL_UPDATED = '9 de dezembro de 2026';

export type LegalSection = { title: string; body: (string | string[])[] };

/** Página de texto legal (termos, privacidade): leitura confortável, índice e contato. */
export default function LegalPage({ title, intro, sections, other }: { title: string; intro: string; sections: LegalSection[]; other: { href: string; label: string } }) {
  return (
    <div className="min-h-screen bg-white">
      <header className="border-b border-slate-100">
        <div className="mx-auto flex max-w-3xl items-center justify-between gap-4 px-5 py-4">
          <Logo />
          <Link href={other.href} className="text-sm font-medium text-slate-600 hover:text-domu-navy">
            {other.label}
          </Link>
        </div>
      </header>
      <main className="mx-auto max-w-3xl px-5 pb-24 pt-12">
        <p className="text-xs font-semibold uppercase tracking-wide text-slate-400">Atualizado em {LEGAL_UPDATED}</p>
        <h1 className="mt-3 font-display text-4xl font-extrabold tracking-tight text-domu-navy">{title}</h1>
        <p className="mt-4 text-lg leading-relaxed text-slate-600">{intro}</p>

        <nav aria-label="Nesta página" className="mt-10 rounded-xl bg-slate-50 p-5">
          <p className="text-sm font-semibold text-domu-navy">Nesta página</p>
          <ol className="mt-3 grid gap-1.5 text-sm text-slate-600 sm:grid-cols-2">
            {sections.map((s, i) => (
              <li key={s.title}>
                <a href={`#s${i + 1}`} className="hover:text-domu-blue hover:underline">
                  {i + 1}. {s.title}
                </a>
              </li>
            ))}
          </ol>
        </nav>

        {sections.map((s, i) => (
          <section key={s.title} id={`s${i + 1}`} className="mt-12 scroll-mt-8">
            <h2 className="font-display text-xl font-bold text-domu-navy">
              {i + 1}. {s.title}
            </h2>
            <div className="mt-3 grid gap-3 text-[15px] leading-relaxed text-slate-700">
              {s.body.map((b, j) =>
                Array.isArray(b) ? (
                  <ul key={j} className="grid list-disc gap-1.5 pl-5">
                    {b.map((li) => (
                      <li key={li}>{li}</li>
                    ))}
                  </ul>
                ) : (
                  <p key={j}>{b}</p>
                ),
              )}
            </div>
          </section>
        ))}

        <p className="mt-14 border-t border-slate-100 pt-6 text-sm text-slate-500">
          Dúvidas? Escreva para{' '}
          <a href={`mailto:${LEGAL_CONTACT}`} className="font-medium text-domu-blue hover:underline">
            {LEGAL_CONTACT}
          </a>
          .
        </p>
      </main>
    </div>
  );
}
