'use client';

import { useMemo, useState } from 'react';
import Link from 'next/link';
import { PanelTitle } from '@/components/painel/ui';
import type { ProductOption } from '@/lib/painel-domu/campaigns';

const MAX_PICK = 5;
const brl = (n: number) => n.toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' });

/** Texto no formato dos grupos de achadinhos (negrito e riscado do WhatsApp). */
export function groupPost(products: ProductOption[], storeName: string, storeUrl: string | null): string {
  if (!products.length) return '';
  const items = products.map((p) => {
    const price = p.price > 0 ? (p.oldPrice ? `De ~${brl(p.oldPrice)}~ por *${brl(p.price)}*` : `Por *${brl(p.price)}*`) : '';
    return [`🔥 *${p.title}*`, price, `👉 ${p.groupLink}`].filter(Boolean).join('\n');
  });
  const head = products.length > 1 ? [`🛍️ *Achadinhos de hoje | ${storeName}*`] : [];
  // Aviso de publicidade no começo do post (CONAR, mai/2026), só quando há produto de loja parceira.
  if (products.some((p) => !p.own)) head.unshift('_#publi · links de afiliado_');
  const foot = storeUrl ? [`Ver a loja toda: ${storeUrl}`] : [];
  return [...head, ...items, ...foot].join('\n\n');
}

const STEPS = [
  { title: 'Crie o grupo no WhatsApp Business', text: 'Use o nome da loja, por exemplo "Achadinhos da {loja}", e a mesma foto do perfil.' },
  { title: 'Deixe só você mandar mensagem', text: 'Em Configurações do grupo, só admins enviam. O grupo fica limpo e ninguém sai por causa de conversa.' },
  { title: 'Espalhe o link de convite', text: 'Na bio do Instagram e do TikTok, no status e na conversa com quem já comprou.' },
  { title: 'Poste todo dia, nos mesmos horários', text: 'De 3 a 5 achadinhos por dia, por exemplo às 12h e às 20h. Um produto por mensagem chama mais clique.' },
];

export function GroupKit({ products, storeName, storeUrl }: { products: ProductOption[]; storeName: string; storeUrl: string | null }) {
  const [picked, setPicked] = useState<string[]>(() => products.slice(0, 1).map((p) => p.id));
  const [copied, setCopied] = useState(false);
  const chosen = useMemo(() => picked.map((id) => products.find((p) => p.id === id)).filter((p): p is ProductOption => Boolean(p)), [picked, products]);
  const text = useMemo(() => groupPost(chosen, storeName, storeUrl), [chosen, storeName, storeUrl]);

  function toggle(id: string) {
    setCopied(false);
    setPicked((x) => (x.includes(id) ? x.filter((y) => y !== id) : x.length >= MAX_PICK ? x : [...x, id]));
  }

  async function copy() {
    try {
      await navigator.clipboard.writeText(text);
      setCopied(true);
    } catch {
      setCopied(false);
    }
  }

  return (
    <section className="panel mt-4 p-5">
      <PanelTitle title="Grupo de achadinhos" hint="O jeito que mais vende hoje: um grupo seu onde você posta as ofertas do dia." />
      <div className="mt-4 grid grid-cols-1 gap-6 xl:grid-cols-[minmax(0,1fr)_minmax(0,1.1fr)_minmax(0,1fr)]">
        <ol className="grid content-start gap-4">
          {STEPS.map((s, i) => (
            <li key={s.title} className="flex gap-3">
              <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-md bg-domu-blue-soft text-[12px] font-bold text-domu-blue">{i + 1}</span>
              <div className="min-w-0">
                <p className="text-sm font-semibold text-domu-ink">{s.title}</p>
                <p className="mt-0.5 text-[13px] leading-relaxed text-slate-500">{s.text.replace('{loja}', storeName)}</p>
              </div>
            </li>
          ))}
          <li className="text-[13px] leading-relaxed text-slate-500">
            Vale também para um Canal do WhatsApp. Quem posta no grupo é você: a Meta não deixa nenhum sistema postar em grupo pela conta oficial.
          </li>
        </ol>

        <div className="min-w-0">
          <p className="text-sm font-medium text-slate-700">
            Escolha os produtos do post <span className="font-normal text-slate-400">(até {MAX_PICK})</span>
          </p>
          {products.length ? (
            <ul className="mt-2 max-h-80 divide-y divide-slate-100 overflow-y-auto rounded-md ring-1 ring-slate-200">
              {products.map((p) => {
                const on = picked.includes(p.id);
                const full = !on && picked.length >= MAX_PICK;
                return (
                  <li key={p.id}>
                    <label className={`flex items-center gap-3 px-3 py-2.5 text-sm ${full ? 'cursor-not-allowed opacity-50' : 'cursor-pointer hover:bg-slate-50'}`}>
                      <input type="checkbox" className="h-4 w-4 accent-domu-blue" checked={on} disabled={full} onChange={() => toggle(p.id)} />
                      <span className="min-w-0 flex-1 truncate text-slate-800">{p.title}</span>
                      {p.price > 0 && <span className="shrink-0 tabular-nums text-slate-500">{brl(p.price)}</span>}
                    </label>
                  </li>
                );
              })}
            </ul>
          ) : (
            <p className="mt-2 rounded-md bg-slate-50 p-3 text-[13px] text-slate-600">
              Os produtos aparecem aqui quando a sua loja estiver no ar.{' '}
              <Link href="/painel/lojas" className="font-semibold text-domu-blue hover:underline">
                Ver minhas lojas
              </Link>
            </p>
          )}
        </div>

        <div className="min-w-0">
          <div className="rounded-lg bg-[#E9E4DC] p-4">
            <div className="rounded-lg rounded-tl-none bg-white p-3 shadow-sm">
              <p className="whitespace-pre-line break-words text-[13.5px] leading-relaxed text-slate-800">{text || 'Escolha um produto para montar o post.'}</p>
            </div>
          </div>
          <div className="mt-3 flex flex-wrap items-center gap-2">
            <button type="button" className="btn-primary disabled:opacity-60" disabled={!text} onClick={copy}>
              {copied ? 'Copiado' : 'Copiar texto'}
            </button>
            <a
              href={text ? `https://wa.me/?text=${encodeURIComponent(text)}` : undefined}
              target="_blank"
              rel="noopener noreferrer"
              aria-disabled={!text}
              className={`btn-ghost ${text ? '' : 'pointer-events-none opacity-60'}`}
            >
              Mandar no WhatsApp
            </a>
          </div>
          <p className="mt-2 text-[13px] text-slate-500">
            &quot;Mandar no WhatsApp&quot; abre o seu WhatsApp para você escolher o grupo. Cada link passa pela sua loja, então os cliques do grupo entram nos seus números.
          </p>
        </div>
      </div>
    </section>
  );
}
