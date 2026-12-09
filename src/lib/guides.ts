import type { Channel } from '@/lib/channels';

/**
 * Guias "Como conectar" de cada programa (página /guias/<programa>, com botão de baixar em PDF).
 * Programa novo = um item aqui; o cartão em Programas mostra o link sozinho.
 * Textos para quem nunca fez isso: frases curtas, o nome exato dos botões, o que esperar.
 */

export type GuideStep = {
  title: string;
  /** Parágrafos e listas (lista = array de strings). */
  body: (string | string[])[];
  /** Mensagem pronta com botão de copiar. */
  copy?: { label: string; text: string };
  /** Link externo do passo. */
  link?: { href: string; label: string };
  tip?: string;
};

export type Guide = {
  channel: Channel;
  slug: string;
  title: string;
  intro: string;
  /** Quanto tempo leva, para a pessoa saber o que esperar. */
  time: string;
  steps: GuideStep[];
  after: string[];
  updated: string;
};

export const GUIDES: Guide[] = [
  {
    channel: 'SHOPEE',
    slug: 'shopee',
    title: 'Como conectar a Shopee',
    intro: 'Com a Shopee conectada, a Domu Sales coloca o seu link de afiliado em todos os produtos e mostra as suas vendas e comissões sozinha. Você faz isso uma vez só.',
    time: 'Uns 10 minutos para pedir e cerca de 5 dias úteis para a Shopee liberar. Enquanto isso, você já pode montar a sua loja.',
    updated: '9 de dezembro de 2026',
    steps: [
      {
        title: 'Entre no Programa de Afiliados da Shopee',
        body: [
          'Abra o site de afiliados e clique em Entrar, usando a mesma conta que você usa para comprar na Shopee.',
          'Preencha a inscrição:',
          [
            'Tipo de Conta: Individual (Empresarial só se você tiver CNPJ).',
            'Rede Social: adicione pelo menos uma. Pode ser o seu Instagram e, em "Other", o link da sua loja na Domu Sales.',
            'Telefone e e-mail: use um e-mail que você abre, é por ele que a Shopee avisa.',
          ],
          'Marque que concorda com os termos e envie.',
        ],
        link: { href: 'https://affiliate.shopee.com.br/', label: 'Abrir o site de afiliados da Shopee' },
        tip: 'Muitas vezes a aprovação sai na hora, mesmo a tela dizendo que pode levar até 3 dias.',
      },
      {
        title: 'Cadastre como você quer receber',
        body: [
          'No painel de afiliados aparece o aviso "complete suas Informações de Pagamento e Fiscais". Clique nele e coloque seus dados e a conta para receber.',
          'Não é obrigatório para conectar, mas sem isso a Shopee não paga as suas comissões.',
        ],
      },
      {
        title: 'Peça o acesso à Open API',
        body: [
          'No menu da esquerda do painel de afiliados, clique em Abrir API. Na primeira vez aparece "você não possui acesso à Plataforma de Open API". É normal: o acesso é liberado a pedido.',
          'Para pedir, fale com o atendimento pelo app da Shopee no celular:',
          ['Abra a aba Eu.', 'Toque em Central de Ajuda.', 'Role até o final, em Atendimento ao Cliente.', 'Toque em Chat Shopee.'],
          'No chat, mande a mensagem abaixo, trocando pelo seu nome de usuário da Shopee:',
        ],
        copy: {
          label: 'Mensagem para a Shopee',
          text: 'Olá! Sou afiliado Shopee (usuário SEU_USUARIO) e gostaria de solicitar acesso à Plataforma Open API de Afiliados.',
        },
        link: {
          href: 'https://help.shopee.com.br/portal/4/article/78354-[Recursos]-Como-entro-em-contato-com-o-Atendimento-ao-Cliente-da-Shopee.',
          label: 'Ver o passo a passo da Shopee para falar com o atendimento',
        },
        tip: 'O chat funciona de segunda a sexta, das 8h às 22h, e no fim de semana das 8h às 20h. Seu nome de usuário aparece no canto de cima do painel de afiliados. A Shopee costuma liberar em até 5 dias úteis.',
      },
      {
        title: 'Monte a sua loja enquanto espera',
        body: [
          'Não precisa esperar a Shopee para começar. Crie a sua loja na Domu Sales e escolha os produtos normalmente.',
          'Até você conectar, os produtos da Shopee abrem com o link comum, ainda sem comissão. Quando você conectar, a Domu troca todos sozinha pelo seu link de afiliado.',
        ],
      },
      {
        title: 'Copie o AppID e a Senha',
        body: [
          'Quando a Shopee liberar, volte em Abrir API. Agora aparecem dois códigos: AppID e Senha.',
          'A Senha da API não é a senha da sua conta Shopee: é um código só para conectar sistemas. Não mande para ninguém.',
        ],
      },
      {
        title: 'Cole na Domu Sales',
        body: [
          'No painel da Domu Sales, abra Programas, ligue a Shopee e cole:',
          ['AppID no campo AppID.', 'Senha no campo Senha (Secret).'],
          'Clique em Conectar minha conta Shopee. Pronto.',
        ],
      },
    ],
    after: [
      'Todos os produtos da Shopee nas suas lojas passam a usar o seu link de afiliado.',
      'Em Produtos → Em alta, os produtos já entram com o seu link.',
      'Vendas e comissões aparecem no painel sozinhas, atualizadas a cada 6 horas.',
    ],
  },
];

export const guideBySlug = (slug: string) => GUIDES.find((g) => g.slug === slug);
export const guideFor = (channel: string) => GUIDES.find((g) => g.channel === channel);
