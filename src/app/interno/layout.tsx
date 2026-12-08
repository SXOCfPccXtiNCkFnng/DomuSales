import type { Metadata } from 'next';
import Link from 'next/link';
import { ArrowLeft } from 'lucide-react';
import { Logo } from '@/components/brand';
import InternoNav from '@/components/interno/InternoNav';
import { requireAdmin } from '@/lib/interno/guard';

export const metadata: Metadata = {
  title: 'Interno · Domu Sales',
  robots: { index: false, follow: false },
};
export const dynamic = 'force-dynamic';

export default async function InternoLayout({ children }: { children: React.ReactNode }) {
  const { account } = await requireAdmin();
  return (
    <div className="min-h-screen bg-[#F3F4F7]">
      <header className="border-b border-slate-200 bg-white">
        <div className="flex flex-wrap items-center justify-between gap-3 px-4 pt-4 sm:px-6 lg:px-8 2xl:px-10">
          <div className="flex items-center gap-3">
            <Logo href="/interno" />
            <span className="rounded-md bg-domu-navy px-2 py-1 text-[11px] font-semibold text-white">Interno</span>
          </div>
          <div className="flex items-center gap-4 text-sm">
            <span className="hidden text-slate-500 sm:inline">{account.email}</span>
            <Link href="/painel" className="inline-flex items-center gap-1.5 font-semibold text-domu-navy hover:text-domu-blue">
              <ArrowLeft className="h-4 w-4" aria-hidden /> Voltar ao painel
            </Link>
          </div>
        </div>
        <div className="mt-2 px-2 sm:px-4 lg:px-6 2xl:px-8">
          <InternoNav />
        </div>
      </header>
      <main className="px-4 py-6 sm:px-6 lg:px-8 lg:py-8 2xl:px-10">{children}</main>
    </div>
  );
}
