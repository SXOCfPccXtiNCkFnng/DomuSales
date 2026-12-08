import Link from 'next/link';
import { StoreMark } from './StoreView';

/** Loja que existe, mas a dona tirou do ar: mostra o nome dela, sem os produtos. */
export default function StorePaused({ name, color }: { name: string; color: string }) {
  return (
    <main className="flex min-h-screen items-center justify-center bg-domu-paper px-5">
      <div className="w-full max-w-md text-center">
        <StoreMark name={name} color={color} size="lg" className="mx-auto !h-14 !min-w-14 !rounded-xl !text-lg" />
        <h1 className="mt-5 font-display text-2xl font-extrabold tracking-tight text-domu-navy">{name} está fora do ar por enquanto</h1>
        <p className="mt-2 text-[15px] leading-relaxed text-slate-500">A loja volta assim que a dona colocar no ar de novo. Guarde este link e tente mais tarde.</p>
        <p className="mt-10 text-xs text-slate-400">
          Loja criada com{' '}
          <Link href="/" target="_blank" rel="noopener noreferrer" className="font-semibold text-slate-500 hover:text-domu-navy">
            Domu Sales
          </Link>
        </p>
      </div>
    </main>
  );
}
