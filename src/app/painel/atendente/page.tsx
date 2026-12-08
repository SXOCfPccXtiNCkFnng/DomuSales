import { Clock, MessageCircle, PackageCheck, QrCode, Settings2, ShoppingBag, Smile } from 'lucide-react';
import { PageHeader, PanelTitle, ProGate } from '@/components/painel/ui';
import { ChatMock } from '@/components/landing/mocks';

const STEPS = [
  { icon: QrCode, title: 'Conecte o seu WhatsApp', body: 'Leia um QR Code com o celular. Seu número continua o mesmo.' },
  { icon: Settings2, title: 'Diga como ela deve falar', body: 'Nome da atendente, jeito de falar e o horário em que ela responde.' },
  { icon: MessageCircle, title: 'Pronto: ela responde', body: 'Tira dúvidas, manda o link certo e anota os pedidos dos seus produtos.' },
];

const DOES = [
  { icon: ShoppingBag, text: 'Indica o produto certo da sua loja e manda o link' },
  { icon: PackageCheck, text: 'Anota pedidos dos seus produtos e te avisa' },
  { icon: Clock, text: 'Responde de dia e de noite, até no fim de semana' },
  { icon: Smile, text: 'Passa a conversa para você quando precisar' },
];

export default function AtendentePage() {
  return (
    <>
      <PageHeader title="Atendente IA" subtitle="Responde quem chama no seu WhatsApp com os produtos da sua loja." />
      <ProGate
        title="A atendente de IA é do plano Pro"
        body="Você conecta o seu WhatsApp e ela atende os clientes usando os produtos da sua loja. Veja abaixo como funciona."
      />

      <div className="mt-4 grid grid-cols-1 gap-4 xl:grid-cols-[minmax(0,1fr)_minmax(0,1.1fr)]">
        <div className="grid content-start gap-4">
          <section className="panel p-5">
            <PanelTitle title="Como ligar" hint="Leva uns 3 minutos." />
            <ol className="mt-4 grid gap-4">
              {STEPS.map((s, i) => (
                <li key={s.title} className="flex gap-4">
                  <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-md bg-domu-blue-soft text-domu-blue">
                    <s.icon className="h-5 w-5" aria-hidden />
                  </span>
                  <div>
                    <p className="text-sm font-semibold text-domu-navy">
                      {i + 1}. {s.title}
                    </p>
                    <p className="mt-0.5 text-sm text-slate-500">{s.body}</p>
                  </div>
                </li>
              ))}
            </ol>
          </section>

          <section className="panel p-5">
            <PanelTitle title="O que ela faz" />
            <ul className="mt-4 grid gap-3 sm:grid-cols-2">
              {DOES.map((d) => (
                <li key={d.text} className="flex items-start gap-3 rounded-md bg-slate-50 p-3 text-sm text-slate-700">
                  <d.icon className="mt-0.5 h-4 w-4 shrink-0 text-domu-blue" aria-hidden />
                  {d.text}
                </li>
              ))}
            </ul>
          </section>
        </div>

        <section className="relative overflow-hidden rounded-lg bg-domu-navy p-6 sm:p-10">
          <p className="mb-6 text-xs font-semibold uppercase tracking-[.14em] text-sky-300">Exemplo de conversa</p>
          <ChatMock />
        </section>
      </div>
    </>
  );
}
