import type { Product, Store } from '@/lib/demo';
import { storeDescription, storeTitle } from '@/lib/seo';

const HOST = (process.env.NEXT_PUBLIC_APP_URL || 'https://sales.domutech.digital').replace(/^https?:\/\//, '').replace(/\/$/, '');

/**
 * Como a loja aparece no Google e quando o link é colado no WhatsApp.
 * Tudo sai do que a pessoa já preencheu: não tem nada para configurar.
 */
export default function SharePreview({ store, products }: { store: Store; products: Product[] }) {
  const name = store.name || 'Nome da sua loja';
  const title = storeTitle({ ...store, name });
  const description = storeDescription({ ...store, name }, products) || 'A frase da sua loja aparece aqui.';
  const headline = store.headline?.trim() || store.tagline?.trim() || 'Loja online';
  const path = `${HOST}/${store.slug || 'sua-loja'}`;

  return (
    <div className="grid gap-4 lg:grid-cols-2">
      <div>
        <p className="mb-2 text-xs font-semibold uppercase tracking-[.14em] text-slate-400">No Google</p>
        <div className="rounded-lg bg-white p-4 ring-1 ring-slate-200">
          <div className="flex items-center gap-2.5">
            <span className="flex h-7 w-7 items-center justify-center rounded-full text-[10px] font-bold text-white" style={{ background: store.color }}>
              {name.charAt(0).toUpperCase()}
            </span>
            <span className="min-w-0 leading-tight">
              <span className="block truncate text-[13px] text-slate-800">{name}</span>
              <span className="block truncate text-[12px] text-slate-500">https://{path.replace('/', ' › ')}</span>
            </span>
          </div>
          <p className="mt-2 line-clamp-2 text-[17px] leading-snug text-[#1a0dab]">{title}</p>
          <p className="mt-1 line-clamp-2 text-[13px] leading-relaxed text-slate-600">{description}</p>
        </div>
      </div>
      <div>
        <p className="mb-2 text-xs font-semibold uppercase tracking-[.14em] text-slate-400">No WhatsApp</p>
        <div className="rounded-lg bg-[#E7DED4] p-3">
          <div className="ml-auto max-w-[320px] rounded-lg rounded-tr-sm bg-[#D9FDD3] p-1.5 shadow-sm">
            <div className="overflow-hidden rounded-md bg-[#CFEFC8]">
              <div className="flex aspect-[1200/630] flex-col justify-between p-3 text-white" style={{ background: `radial-gradient(70% 90% at 100% 0%, ${store.color}, #0B0C10 70%)` }}>
                <span className="flex items-center gap-1.5 text-[9px] font-semibold">
                  <span className="flex h-4 w-4 items-center justify-center rounded-[3px] text-[7px]" style={{ background: store.color }}>
                    {name.charAt(0).toUpperCase()}
                  </span>
                  {name}
                </span>
                <span className="line-clamp-2 text-[15px] font-bold leading-tight">{headline}</span>
                <span className="truncate text-[8px] text-white/70">{path}</span>
              </div>
              <div className="px-2.5 py-2">
                <p className="truncate text-[13px] font-semibold text-slate-800">{title}</p>
                <p className="line-clamp-2 text-[12px] text-slate-600">{description}</p>
                <p className="mt-0.5 text-[11px] text-slate-500">{HOST}</p>
              </div>
            </div>
            <p className="px-1.5 pt-1.5 text-[13px] text-[#027EB5]">https://{path}</p>
          </div>
        </div>
      </div>
      <p className="text-[13px] text-slate-500 lg:col-span-2">
        Sem precisar configurar nada: a loja e cada produto ganham página própria no Google, com nome, preço e foto, e entram sozinhos no mapa do site.
      </p>
    </div>
  );
}
