'use client';

import { useEffect, useRef, useState } from 'react';
import QRCode from 'qrcode';
import { Check, Copy, Download, MessageCircle, X } from 'lucide-react';

/**
 * Textos prontos para divulgar a loja (bio, status, legenda).
 * Com produto de loja parceira, o aviso de publicidade vem logo no começo, visível sem clicar em
 * "mais" (Guia de Publicidade por Influenciadores do CONAR, mai/2026: link de afiliado é publicidade).
 */
export function shareTexts(name: string, url: string, hasOwn: boolean, affiliate = true) {
  const ad = affiliate ? '#publi ' : '';
  return [
    { id: 'bio', label: 'Bio do Instagram e do TikTok', text: `🛍️ Minha loja: ${url}${affiliate ? '\nLinks de afiliado: posso ganhar comissão' : ''}` },
    {
      id: 'status',
      label: 'Status do WhatsApp',
      text: `${ad}Montei a ${name}! Separei os achados que eu uso e indico de verdade${hasOwn ? ', e tem coisa minha a pronta entrega' : ''}. Dá uma olhada: ${url}`,
    },
    {
      id: 'legenda',
      label: 'Legenda de post ou vídeo',
      text: `${ad}Os produtos deste vídeo estão todos na minha loja, com o link certinho de cada um 👉 ${url}\n\nSalva para não perder!`,
    },
  ];
}

function CopyButton({ text, label = 'Copiar' }: { text: string; label?: string }) {
  const [copied, setCopied] = useState(false);
  const copy = async () => {
    try {
      await navigator.clipboard.writeText(text);
      setCopied(true);
      setTimeout(() => setCopied(false), 1800);
    } catch {
      /* sem permissão de área de transferência */
    }
  };
  return (
    <button
      type="button"
      onClick={copy}
      className="inline-flex h-9 shrink-0 items-center gap-1.5 rounded-md bg-white px-3 text-xs font-semibold text-domu-navy shadow-sm ring-1 ring-slate-200 transition hover:text-domu-blue active:scale-[.97]"
    >
      {copied ? <Check className="h-3.5 w-3.5 text-emerald-600" aria-hidden /> : <Copy className="h-3.5 w-3.5" aria-hidden />}
      {copied ? 'Copiado' : label}
    </button>
  );
}

/** Janela "Divulgar a loja": link, textos prontos e compartilhar no WhatsApp. */
export default function ShareKit({
  name,
  url,
  hasOwn,
  affiliate = true,
  published,
  onClose,
}: {
  name: string;
  url: string;
  hasOwn: boolean;
  /** Tem produto de loja parceira (comissão): os textos levam o aviso de publicidade. */
  affiliate?: boolean;
  published: boolean;
  onClose: () => void;
}) {
  const dialog = useRef<HTMLDialogElement>(null);
  // Abre como janela (com fundo escuro e Esc para fechar). Ao desmontar, sai da página junto.
  useEffect(() => {
    const d = dialog.current;
    if (d && !d.open) d.showModal();
  }, []);
  const texts = shareTexts(name, url, hasOwn, affiliate);
  // QR code da loja (para cartão, embalagem, balcão). Feito no navegador, sem serviço de fora.
  const [qr, setQr] = useState('');
  useEffect(() => {
    QRCode.toDataURL(url, { width: 768, margin: 2, color: { dark: '#0B0C10', light: '#FFFFFF' } })
      .then(setQr)
      .catch(() => setQr(''));
  }, [url]);
  const host = url.replace(/^https?:\/\//, '');

  return (
    <dialog
      ref={dialog}
      onClose={onClose}
      onClick={(e) => e.target === dialog.current && onClose()}
      aria-labelledby="share-title"
      className="w-[min(560px,calc(100vw-2rem))] rounded-xl bg-white p-0 shadow-2xl backdrop:bg-black/50"
    >
      <div className="flex items-start justify-between gap-4 border-b border-slate-100 p-5">
        <div>
          <h2 id="share-title" className="font-display text-lg font-bold text-domu-navy">
            Divulgar {name}
          </h2>
          <p className="mt-0.5 text-sm text-slate-500">Copie e cole onde seus clientes estão.</p>
        </div>
        <button
          type="button"
          onClick={onClose}
          aria-label="Fechar"
          className="flex h-9 w-9 items-center justify-center rounded-md text-slate-400 hover:bg-slate-100 hover:text-slate-700"
        >
          <X className="h-4 w-4" aria-hidden />
        </button>
      </div>

      <div className="grid gap-4 p-5">
        {!published && <p className="rounded-md bg-amber-50 px-3 py-2 text-[13px] text-amber-800">A loja ainda é um rascunho: coloque no ar antes de divulgar o link.</p>}

        <div>
          <p className="text-xs font-medium text-slate-600">Link da loja</p>
          <div className="mt-1.5 flex items-center gap-2 rounded-md bg-slate-50 p-1.5 pl-3 text-sm">
            <span className="truncate font-medium text-domu-navy">{host}</span>
            <span className="ml-auto">
              <CopyButton text={url} label="Copiar link" />
            </span>
          </div>
        </div>

        {qr && (
          <div className="flex items-center gap-4 rounded-md bg-slate-50 p-3">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={qr} alt={`QR code da loja ${name}`} width={96} height={96} className="h-24 w-24 shrink-0 rounded-md bg-white" />
            <div className="min-w-0">
              <p className="text-sm font-semibold text-domu-navy">QR code da loja</p>
              <p className="mt-0.5 text-[13px] leading-snug text-slate-500">Para cartão, embalagem, etiqueta e balcão. Quem aponta a câmera abre a loja.</p>
              <a
                href={qr}
                download={`qr-${host.replace(/[^a-z0-9]+/gi, '-')}.png`}
                className="mt-2 inline-flex h-9 items-center gap-1.5 rounded-md bg-white px-3 text-xs font-semibold text-domu-navy shadow-sm ring-1 ring-slate-200 transition hover:text-domu-blue active:scale-[.97]"
              >
                <Download className="h-3.5 w-3.5" aria-hidden /> Baixar QR code
              </a>
            </div>
          </div>
        )}

        {texts.map((t) => (
          <div key={t.id}>
            <p className="text-xs font-medium text-slate-600">{t.label}</p>
            <div className="mt-1.5 flex items-start gap-2 rounded-md bg-slate-50 p-3">
              <p className="min-w-0 flex-1 whitespace-pre-line text-sm leading-relaxed text-slate-700">{t.text}</p>
              <CopyButton text={t.text} />
            </div>
          </div>
        ))}

        <a
          href={`https://wa.me/?text=${encodeURIComponent(texts[1].text)}`}
          target="_blank"
          rel="noopener"
          className="flex min-h-[44px] items-center justify-center gap-2 rounded-lg bg-[#25D366] text-sm font-semibold text-white transition hover:bg-[#1EBE5A] active:scale-[.98]"
        >
          <MessageCircle className="h-4 w-4" aria-hidden /> Mandar no WhatsApp
        </a>
      </div>
    </dialog>
  );
}
