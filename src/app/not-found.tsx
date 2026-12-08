import Link from 'next/link';
import { Logo } from '@/components/brand';

export default function NotFound() {
  return (
    <main className="flex min-h-screen flex-col items-center justify-center gap-4 px-4 text-center">
      <Logo />
      <h1 className="font-display text-2xl font-extrabold text-domu-navy">Esta loja não existe ou saiu do ar.</h1>
      <Link href="/" className="btn-dark">Conhecer a Domu Sales</Link>
    </main>
  );
}
