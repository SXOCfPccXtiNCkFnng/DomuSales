import Link from 'next/link';
import { initials } from './StoreView';

/** Loja que existe, mas a dona tirou do ar: mostra o nome dela, sem os produtos. */
export default function StorePaused({ name, color }: { name: string; color: string }) {
  return (
    <main className="flex min-h-screen items-center justify-center bg-domu-paper px-5">
      <div className="w-full max-w-md text-center">
        <span className="mx-auto flex h-14 w-14 items-center justify-center rounded-xl font-display text-lg font-extrabold text-white" style={{ background: color }}>
          {initials(name)}
        </span>
        <h1 className="mt-5 font-display text-2xl font-extrabold tracking-tight text-domu-navy">{name} está fora do ar por enquanto</h1>
        <p className="mt-2 text-[15px] leading-relaxed text-slate-500">A loja volta assim que a dona colocar no ar de novo. Guarde este link e tente mais tarde.</p>
        <p className="mt-10 text-xs text-slate-400">
          Loja criada com{' '}
          <Link href="/" className="font-semibold text-slate-500 hover:text-domu-navy">
            Domu Sales
          </Link>
        </p>
      </div>
    </main>
  );
}
