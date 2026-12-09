import Image from 'next/image';
import Link from 'next/link';
import { CHANNEL_LABELS, type Channel, type Product } from '@/lib/demo';
import { Package, Store } from 'lucide-react';
import { channelDef, type ChannelDef } from '@/lib/channels';

export function Logo({ href = '/', light = false, textClassName = '' }: { href?: string; light?: boolean; textClassName?: string }) {
  return (
    <Link href={href} className="flex items-center gap-2.5 rounded-lg focus-visible:outline focus-visible:outline-2 focus-visible:outline-domu-blue">
      <Image src="/logo-domu.png" alt="Domu" width={32} height={32} className="h-8 w-8 shrink-0" priority />
      <span className={`whitespace-nowrap font-display text-[17px] font-extrabold tracking-tight ${light ? 'text-white' : 'text-domu-navy'} ${textClassName}`}>
        Domu <span className={light ? 'text-sky-300' : 'text-domu-blue'}>Sales</span>
      </span>
    </Link>
  );
}

/** Ícone oficial do programa num quadrado branco (ou na cor da marca, se o logo for branco). */
/** bare: o ícone ocupa todo o espaço, com as cores da própria marca, sem o quadrado branco por trás. */
export function ProgramLogo({ program, size = 32, className = '', bare = false }: { program: ChannelDef; size?: number; className?: string; bare?: boolean }) {
  if (!program.logo) {
    return (
      <span
        className={`inline-block shrink-0 rounded-full ring-1 ring-black/10 ${className}`}
        style={{ width: size / 3, height: size / 3, background: program.color }}
        aria-hidden
      />
    );
  }
  if (bare) {
    return (
      <span
        className={`theme-keep relative inline-block shrink-0 overflow-hidden ${className}`}
        style={{ width: size, height: size, background: program.logoBg ?? program.color }}
        aria-hidden
      >
        <Image src={program.badge ?? program.logo} alt="" width={size} height={size} unoptimized className="h-full w-full object-cover" />
      </span>
    );
  }
  return (
    <span
      className={`theme-keep inline-flex shrink-0 items-center justify-center overflow-hidden rounded-[28%] bg-white ring-1 ring-slate-900/[.06] ${className}`}
      style={{ width: size, height: size, background: program.logoBg }}
      aria-hidden
    >
      <Image src={program.logo} alt="" width={size} height={size} unoptimized className="h-[78%] w-[78%] object-contain" />
    </span>
  );
}

/** Ícone de qualquer canal: o logo da marca nas cores dela, ou um ícone para as vendas próprias. */
export function ChannelIcon({ channel, size = 28, className = '' }: { channel: Channel; size?: number; className?: string }) {
  const def = channelDef(channel);
  if (def.logo) return <ProgramLogo program={def} size={size} bare className={`rounded-md ${className}`} />;
  const Icon = channel === 'PRESENCIAL' ? Store : Package;
  return (
    <span
      className={`theme-keep inline-flex shrink-0 items-center justify-center rounded-md text-white ${className}`}
      style={{ width: size, height: size, background: def.color }}
      aria-hidden
    >
      <Icon style={{ width: size * 0.55, height: size * 0.55 }} />
    </span>
  );
}

export function ChannelBadge({ channel, small = false }: { channel: Channel; small?: boolean }) {
  return (
    <span className={`inline-flex items-center gap-1.5 font-medium text-slate-600 ${small ? 'text-[11px]' : 'text-xs'}`}>
      <ChannelIcon channel={channel} size={small ? 16 : 20} className="!rounded" />
      {CHANNEL_LABELS[channel]}
    </span>
  );
}

/** Foto do produto, recortada no quadro e com zoom leve no hover do card (grupo). */
export function ProductThumb({
  product,
  className = '',
  sizes = '(max-width: 640px) 50vw, 25vw',
  priority = false,
}: {
  product: Product;
  className?: string;
  sizes?: string;
  priority?: boolean;
}) {
  // Sem foto: o nome do produto no lugar, em vez de um quadrado vazio.
  if (!product.image || product.image === '/produto-sem-foto.svg')
    return (
      <div className={`relative flex items-center justify-center overflow-hidden rounded-xl p-4 text-center ${className}`} style={{ background: product.tint || '#EEF0F4' }}>
        <span className="store-head line-clamp-4 text-balance text-base leading-snug text-slate-500 sm:text-lg">{product.title}</span>
      </div>
    );
  const remote = product.image.startsWith('http://') || product.image.startsWith('https://');
  return (
    <div className={`relative overflow-hidden rounded-xl ${className}`} style={{ background: product.tint }}>
      <Image
        src={product.image}
        alt={product.title}
        fill
        sizes={sizes}
        priority={priority}
        unoptimized={remote}
        className="object-cover transition-transform duration-500 ease-out group-hover:scale-[1.03]"
      />
    </div>
  );
}
