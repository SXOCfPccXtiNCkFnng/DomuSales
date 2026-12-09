import type { Metadata } from 'next';
import LegalPage, { LEGAL_CONTACT, type LegalSection } from '@/components/LegalPage';

export const metadata: Metadata = {
  title: 'Política de privacidade · Domu Sales',
  description: 'Quais dados a Domu Sales guarda, para quê, com quem compartilha e como você controla seus dados (LGPD).',
};

// Revisado em dez/2026. Reflete o que o sistema faz hoje; ainda vale passar por um advogado.
const SECTIONS: LegalSection[] = [
  {
    title: 'Quem cuida dos seus dados',
    body: [
      `A Domu Tech, dona da Domu Sales, é a responsável pelos dados das contas (a controladora, como diz a LGPD). Para qualquer assunto de privacidade, inclusive falar com o nosso encarregado de dados, escreva para ${LEGAL_CONTACT}.`,
      'Os dados dos clientes que você mesma atende pelo WhatsApp são seus: você é a responsável por eles.',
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
        'o plano escolhido e, quando a cobrança estiver ativa, a situação dos pagamentos (os dados do cartão ficam com o parceiro de pagamento);',
        'suas lojas, produtos, fotos enviadas, vendas que você lança e os programas de afiliados que você liga;',
        'se você conectar um programa (como a Shopee), as chaves de acesso, guardadas cifradas, e as vendas e comissões que o programa informa: número do pedido, produto, valor, comissão, situação e data. O programa não nos passa dados de quem comprou;',
        'suas escolhas de avisos.',
      ],
    ],
  },
  {
    title: 'Dados de quem visita as lojas',
    body: [
      'Quem visita uma loja não precisa se cadastrar. Contamos visitas e cliques nos produtos de forma agregada (por exemplo, "120 visitas na terça") para mostrar os números à dona da loja. Não guardamos nome nem criamos perfil de quem visita.',
      'Quando o cliente pede um produto pelo WhatsApp, a conversa acontece direto entre ele e a loja, no WhatsApp. A Domu Sales não vê essa conversa.',
      'Ao clicar num produto de loja parceira, o cliente vai para o site da parceira (Shopee, Mercado Livre etc.), que tem a própria política de privacidade.',
    ],
  },
  {
    title: 'Para que usamos e com que base',
    body: [
      [
        'manter sua conta e suas lojas no ar, mostrar os números no painel e trazer as vendas dos programas conectados (para cumprir o contrato com você);',
        'mandar os e-mails da conta, como boas-vindas, link para senha nova e aviso de senha trocada (contrato);',
        'mandar resumos, dicas e novidades, só se você deixar ligado em Avisos (consentimento, que você pode tirar quando quiser);',
        'proteger a conta e o sistema, por exemplo bloqueando depois de muitas senhas erradas (interesse legítimo de manter o serviço seguro);',
        'cumprir obrigações da lei e responder a autoridades (obrigação legal).',
      ],
      'Não vendemos seus dados e não usamos para anúncios de terceiros.',
    ],
  },
  {
    title: 'Com quem compartilhamos',
    body: [
      'Só com empresas que ajudam a Domu Sales a funcionar, e só o necessário para cada uma:',
      [
        'Vercel: hospedagem do site;',
        'Supabase: banco de dados e armazenamento das fotos;',
        'Google (Gemini): inteligência artificial, quando você pede textos ou imagens para a loja. Enviamos o nome e os produtos da loja, não seus dados pessoais;',
        'Resend: envio dos e-mails da conta;',
        'os programas que você conectar (como a Shopee): só as consultas feitas com as suas chaves;',
        'o parceiro de pagamento, quando a cobrança estiver ativa: nome, e-mail e o que for preciso para cobrar.',
      ],
      'Alguns desses serviços guardam dados em servidores fora do Brasil. Nesses casos, escolhemos empresas que seguem padrões de proteção compatíveis com a LGPD.',
      'Também podemos compartilhar se uma autoridade pedir, nos casos previstos em lei.',
    ],
  },
  {
    title: 'Cookies',
    body: [
      'Usamos só os cookies necessários: um para manter você conectado ao painel e outro para lembrar se a barra lateral fica aberta ou encolhida. Não usamos cookies de anúncio nem de rastreamento.',
      'Nas lojas, o navegador guarda o pedido em andamento e se a visita já foi contada, só no seu aparelho.',
    ],
  },
  {
    title: 'Seus direitos',
    body: [
      'Pela LGPD, você pode a qualquer momento:',
      [
        'saber quais dados temos e baixar uma cópia (Configurações › Seus dados › Baixar);',
        'corrigir seu nome, e-mail e WhatsApp (Configurações › Perfil);',
        'escolher quais avisos recebe (Configurações › Avisos);',
        'desconectar um programa (Programas) e apagar as chaves dele;',
        'excluir a conta e tudo dela (Configurações › Seus dados › Excluir conta);',
        'pedir informação sobre com quem compartilhamos e reclamar na ANPD (Autoridade Nacional de Proteção de Dados).',
      ],
      `Para qualquer outro pedido, escreva para ${LEGAL_CONTACT}. Respondemos em até 15 dias.`,
    ],
  },
  {
    title: 'Por quanto tempo guardamos',
    body: [
      'Enquanto a conta existir. Ao excluir a conta, apagamos na hora a conta, as lojas, os produtos, as vendas, as chaves dos programas, as fotos enviadas e os aparelhos conectados. Cópias de segurança são apagadas em até 30 dias.',
      'Links para criar senha nova valem 1 hora e são apagados depois de usados. Registros que a lei manda guardar (por exemplo, de pagamentos) ficam pelo prazo da lei, mesmo depois de a conta ser excluída.',
      'Registros de acesso (data, hora, IP e navegador de cada entrada, saída e troca de senha ou e-mail) ficam guardados em sigilo por 6 meses, como manda o Marco Civil da Internet (art. 15), e depois são apagados. Só são entregues com ordem de um juiz.',
    ],
  },
  {
    title: 'Segurança',
    body: [
      'A senha é cifrada, a sessão usa um cookie que o site não consegue ler por código, as chaves dos programas ficam cifradas e o banco de dados só aceita acesso do nosso servidor. Nenhum sistema é perfeito: se acontecer um incidente que possa afetar seus dados, avisamos você e a ANPD, como manda a lei.',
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
