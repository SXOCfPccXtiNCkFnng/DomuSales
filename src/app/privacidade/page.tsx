import type { Metadata } from 'next';
import LegalPage, { LEGAL_CONTACT, type LegalSection } from '@/components/LegalPage';

export const metadata: Metadata = {
  title: 'Política de privacidade · Domu Sales',
  description: 'Quais dados a Domu Sales guarda, para quê, com quem compartilha e como você controla seus dados (LGPD).',
};

// Rascunho: revisar com um advogado antes de lançar. Reflete o que o sistema faz hoje.
const SECTIONS: LegalSection[] = [
  {
    title: 'Quem cuida dos seus dados',
    body: [
      `A Domu Tech, dona da Domu Sales, é a responsável pelos dados das contas (controladora, como diz a LGPD). Contato para assuntos de privacidade: ${LEGAL_CONTACT}.`,
    ],
  },
  {
    title: 'Dados de quem tem conta',
    body: [
      'Guardamos só o necessário para a sua conta e as suas lojas funcionarem:',
      [
        'nome, e-mail e, se você informar, o WhatsApp de contato;',
        'a senha, guardada de forma cifrada (nem nós conseguimos ler);',
        'os aparelhos conectados (o tipo de navegador e quando entrou), para você poder sair deles;',
        'suas lojas, produtos, fotos enviadas, vendas que você lança e os programas de afiliados que você liga;',
        'suas escolhas de avisos.',
      ],
    ],
  },
  {
    title: 'Dados de quem visita as lojas',
    body: [
      'Quem visita uma loja não precisa se cadastrar. Contamos visitas e cliques nos produtos de forma agregada (por exemplo, "120 visitas na terça") para mostrar os números à dona da loja. Não guardamos nome, endereço de IP nem criamos perfil de quem visita.',
      'Quando o cliente pede um produto pelo WhatsApp, a conversa acontece direto entre ele e a loja, no WhatsApp. A Domu Sales não vê essa conversa.',
      'Ao clicar num produto de loja parceira, o cliente vai para o site da parceira (Shopee, Mercado Livre etc.), que tem a própria política de privacidade.',
    ],
  },
  {
    title: 'Para que usamos',
    body: [
      [
        'manter sua conta e suas lojas no ar;',
        'mostrar os números da loja no painel;',
        'mandar os avisos que você escolheu (resumo da semana, aviso de venda, novidades);',
        'proteger a conta (bloqueio depois de muitas senhas erradas, por exemplo);',
        'cumprir a lei.',
      ],
      'Não vendemos seus dados e não usamos para anúncios de terceiros.',
    ],
  },
  {
    title: 'Com quem compartilhamos',
    body: [
      'Só com empresas que ajudam a Domu Sales a funcionar, e só o necessário:',
      [
        'hospedagem e banco de dados (os servidores onde a Domu Sales roda);',
        'o serviço de inteligência artificial, quando você pede textos ou imagens para a loja (enviamos o nome e os produtos da loja, não seus dados pessoais);',
        'o serviço de e-mail, para mandar os avisos.',
      ],
      'Também podemos compartilhar se uma autoridade pedir, nos casos previstos em lei.',
    ],
  },
  {
    title: 'Cookies',
    body: [
      'Usamos só os cookies necessários: um para manter você conectado ao painel e outro para lembrar se a barra lateral fica aberta ou encolhida. Não usamos cookies de anúncio.',
      'Nas lojas, o navegador guarda o pedido em andamento e se a visita já foi contada, só no seu aparelho.',
    ],
  },
  {
    title: 'Seus direitos',
    body: [
      'Pela LGPD, você pode a qualquer momento:',
      [
        'baixar uma cópia dos seus dados (Configurações › Seus dados › Baixar);',
        'corrigir seu nome, e-mail e WhatsApp (Configurações › Perfil);',
        'escolher quais avisos recebe (Configurações › Avisos);',
        'excluir a conta e tudo dela (Configurações › Seus dados › Excluir conta).',
      ],
      `Para qualquer outro pedido, escreva para ${LEGAL_CONTACT}. Respondemos em até 15 dias.`,
    ],
  },
  {
    title: 'Por quanto tempo guardamos',
    body: [
      'Enquanto a conta existir. Ao excluir a conta, apagamos na hora a conta, as lojas, os produtos, as fotos enviadas e os aparelhos conectados. Cópias de segurança são apagadas em até 30 dias.',
    ],
  },
  {
    title: 'Segurança',
    body: [
      'A senha é cifrada, a sessão usa um cookie que o site não consegue ler por código, e o banco de dados só aceita acesso do nosso servidor. Nenhum sistema é perfeito: se acontecer um incidente que afete seus dados, avisamos você e a ANPD, como manda a lei.',
    ],
  },
  {
    title: 'Mudanças nesta política',
    body: ['Se esta política mudar, avisamos pelo e-mail da conta antes de a mudança valer.'],
  },
];

export default function PrivacidadePage() {
  return (
    <LegalPage
      title="Política de privacidade"
      intro="Quais dados a Domu Sales guarda, para quê e como você controla tudo isso. Sem letra miúda."
      sections={SECTIONS}
      other={{ href: '/termos', label: 'Termos de uso' }}
    />
  );
}
