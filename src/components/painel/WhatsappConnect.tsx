'use client';

import { useEffect, useRef, useState } from 'react';
import Script from 'next/script';
import { Loader2 } from 'lucide-react';
import { connectWhatsappAction } from '@/lib/painel-domu/actions';

type FbLoginResponse = { authResponse?: { code?: string } | null };
type Fb = {
  init: (p: { appId: string; autoLogAppEvents?: boolean; xfbml?: boolean; version: string }) => void;
  login: (cb: (r: FbLoginResponse) => void, p: Record<string, unknown>) => void;
};

let fbReady = false;

/**
 * Conectar o WhatsApp pela janela oficial da Meta (Embedded Signup com coexistência):
 * a pessoa entra com o Facebook da empresa e lê um QR code com o WhatsApp Business do
 * celular. O número continua funcionando no celular. O código que a Meta devolve vai para o
 * servidor, que pede ao PainelDomu para terminar a conexão.
 */
export function WhatsappConnect({
  appId,
  configId,
  label = 'Conectar meu WhatsApp',
  onDone,
}: {
  appId: string;
  configId: string;
  label?: string;
  onDone: (phone?: string) => void;
}) {
  const [sdk, setSdk] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const session = useRef<{ wabaId?: string; phoneNumberId?: string }>({});
  const stuck = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);

  useEffect(() => {
    // A Meta manda os ids da conta e do número por postMessage quando a pessoa termina.
    function onMessage(e: MessageEvent) {
      if (typeof e.origin !== 'string' || !e.origin.endsWith('facebook.com')) return;
      try {
        const data = JSON.parse(typeof e.data === 'string' ? e.data : JSON.stringify(e.data));
        if (data.type !== 'WA_EMBEDDED_SIGNUP') return;
        if (['FINISH', 'FINISH_ONLY_WABA', 'FINISH_WHATSAPP_BUSINESS_APP_ONBOARDING'].includes(data.event)) {
          session.current = { wabaId: data.data?.waba_id, phoneNumberId: data.data?.phone_number_id };
        }
      } catch {
        /* outras mensagens da página */
      }
    }
    window.addEventListener('message', onMessage);
    if ((window as unknown as { FB?: Fb }).FB && fbReady) setSdk(true);
    return () => {
      window.removeEventListener('message', onMessage);
      clearTimeout(stuck.current);
    };
  }, []);

  async function finish(code: string) {
    // Os ids chegam por postMessage logo depois do retorno: espera até 1,5 s.
    const started = Date.now();
    while (!session.current.wabaId && Date.now() - started < 1500) await new Promise((r) => setTimeout(r, 100));
    const res = await connectWhatsappAction({ code, ...session.current });
    setBusy(false);
    if (!res.ok) return setError(res.message);
    onDone(res.phone);
  }

  function open() {
    const FB = (window as unknown as { FB?: Fb }).FB;
    if (!FB) return setError('A conexão com a Meta ainda está carregando. Espere uns segundos e tente de novo.');
    setError('');
    setBusy(true);
    session.current = {};
    clearTimeout(stuck.current);
    // Se a pessoa fechar a janela pelo X, a Meta às vezes não avisa: libera o botão depois de 90 s.
    stuck.current = setTimeout(() => {
      setBusy(false);
      setError('A Meta não respondeu. Tente de novo; se continuar, desligue o bloqueador de anúncios para este site.');
    }, 90_000);
    // A Meta exige uma função comum (não async) como retorno.
    FB.login(
      function (r) {
        clearTimeout(stuck.current);
        const code = r?.authResponse?.code;
        if (!code) {
          setBusy(false);
          setError('A conexão não terminou. Na janela da Meta, escolha conectar o WhatsApp Business que já está no seu celular.');
          return;
        }
        void finish(code);
      },
      {
        config_id: configId,
        response_type: 'code',
        override_default_response_type: true,
        extras: { setup: {}, featureType: 'whatsapp_business_app_onboarding', sessionInfoVersion: '3' },
      },
    );
  }

  return (
    <div className="grid gap-2">
      <Script
        src="https://connect.facebook.net/pt_BR/sdk.js"
        strategy="afterInteractive"
        onReady={() => {
          const FB = (window as unknown as { FB?: Fb }).FB;
          if (!FB) return;
          if (!fbReady) {
            FB.init({ appId, autoLogAppEvents: true, xfbml: false, version: 'v21.0' });
            fbReady = true;
          }
          setSdk(true);
        }}
      />
      <button type="button" onClick={open} disabled={!sdk || busy} className="btn-primary w-full sm:w-auto disabled:opacity-60">
        {busy ? <Loader2 className="h-4 w-4 animate-spin" aria-hidden /> : null}
        {busy ? 'Conectando…' : sdk ? label : 'Carregando…'}
      </button>
      {error && (
        <p role="alert" className="text-[13px] text-red-600">
          {error}
        </p>
      )}
    </div>
  );
}
