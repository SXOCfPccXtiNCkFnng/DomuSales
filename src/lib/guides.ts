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
  {
    channel: 'AMAZON',
    slug: 'amazon',
    title: 'Como conectar a Amazon',
    intro: 'Com a sua tag de afiliado salva, todo link da Amazon nas suas lojas sai com a sua comissão, mesmo que você cole o link comum do produto. Você faz isso uma vez só.',
    time: 'Uns 15 minutos. A inscrição costuma ser aprovada na hora.',
    updated: '9 de dezembro de 2026',
    steps: [
      {
        title: 'Crie a sua loja primeiro',
        body: [
          'A Amazon pede o endereço do site onde você vai divulgar. Se ainda não tem, crie a sua loja na Domu Sales antes: o endereço dela serve (sales.domutech.digital/sua-loja).',
        ],
      },
      {
        title: 'Inscreva-se no Programa de Associados',
        body: [
          'Abra o site de Associados e clique em Inscreva-se, usando a mesma conta que você usa para comprar na Amazon.',
          'Na inscrição:',
          [
            'Informações da conta: seu nome, endereço e telefone.',
            'Sites e aplicativos: cole o endereço da sua loja na Domu Sales. Se quiser, coloque também o seu Instagram ou TikTok.',
            'Perfil: escolha um ID de loja (vira a sua tag, terminada em -20), conte em poucas palavras do que é a sua loja e marque os assuntos dela.',
          ],
        ],
        link: { href: 'https://associados.amazon.com.br/', label: 'Abrir o site de Associados da Amazon' },
      },
      {
        title: 'Copie a sua tag',
        body: [
          'No fim da inscrição aparece "Parabéns" com o seu ID de Associado, por exemplo sualoja-20. Ele também fica no canto de cima da Central de Associados.',
          'Essa tag é o que diz à Amazon que a venda veio de você.',
        ],
      },
      {
        title: 'Cole na Domu Sales',
        body: [
          'No painel da Domu Sales, abra Programas, ligue a Amazon, cole a tag e salve.',
          'A partir daí, a Domu coloca a sua tag em todo link da Amazon que entrar nas suas lojas.',
        ],
      },
      {
        title: 'Escolha os produtos',
        body: [
          'Abra o produto na Amazon e copie o endereço da barra do navegador. Não precisa de mais nada: a Domu põe a sua tag.',
          'Se preferir, use a barra SiteStripe, que aparece no topo das páginas da Amazon quando você está logado na conta de Associado: clique em Obter link → Texto e copie.',
          'Na Domu Sales, cole em Produtos. Para colocar muitos de uma vez, use a aba Vários links na loja: cole um link por linha e a Domu busca nome, preço e foto de cada um.',
        ],
        tip: 'Links curtos (amzn.to ou link.amazon) gerados pela SiteStripe já vêm com a sua tag e ficam como estão.',
      },
      {
        title: 'Cadastre como você quer receber',
        body: ['Na Central de Associados, abra a sua conta → Informações fiscais e de pagamento e preencha.', 'Sem isso a Amazon não paga as comissões.'],
      },
      {
        title: 'Faça a primeira venda em até 180 dias',
        body: [
          'A Amazon só aprova a conta de vez depois da primeira venda feita pelo seu link. Se não sair nenhuma venda em 180 dias, ela fecha a conta e você precisa se inscrever de novo.',
          'Divulgue a sua loja: o botão Divulgar, em Minhas lojas, tem textos prontos para a bio, o status e as legendas.',
        ],
      },
    ],
    after: [
      'Todo produto da Amazon nas suas lojas abre com a sua tag de afiliado.',
      'O rodapé da sua loja mostra o aviso que a Amazon exige: "Como Associado da Amazon, ganho com compras qualificadas."',
      'Os cliques aparecem no painel da Domu Sales. As vendas e comissões, por enquanto, você vê no relatório da Central de Associados: a Amazon só libera a busca automática de produtos e dados para quem já tem vendas.',
    ],
  },
  {
    channel: 'MERCADO_LIVRE',
    slug: 'mercado-livre',
    title: 'Como usar o Mercado Livre',
    intro: 'No Mercado Livre, a comissão vai pela sua etiqueta de afiliado. Você cola um link gerado na sua conta uma vez só, e a Domu Sales coloca a sua etiqueta em todos os produtos do Mercado Livre da sua loja.',
    time: 'Uns 10 minutos para entrar no programa. Depois, 1 minuto para conectar.',
    updated: '10 de dezembro de 2026',
    steps: [
      {
        title: 'Entre no Programa de Afiliados do Mercado Livre',
        body: [
          'Entre na sua conta do Mercado Livre e procure por "Afiliados Mercado Livre". Faça a inscrição com a mesma conta que você usa para comprar.',
          'Quando for aprovado, aparece no topo das páginas de produto uma barra de afiliado, com quanto você ganha naquele produto (por exemplo, GANHOS 5%).',
        ],
        tip: 'A comissão muda de categoria para categoria. Olhe o GANHOS na barra antes de escolher o produto.',
      },
      {
        title: 'Gere um link, de qualquer produto',
        body: [
          'Abra qualquer produto no Mercado Livre, logado na sua conta de afiliado.',
          'Na barra de afiliado, clique em Compartilhar (ou Gerar link) e copie o link. Ele começa com meli.la.',
        ],
        tip: 'É um link só, uma vez. Ele carrega a sua etiqueta de afiliado, que vale para todos os produtos.',
      },
      {
        title: 'Cole em Programas',
        body: [
          'Na Domu Sales, abra Programas, ligue o Mercado Livre e cole o link no campo do cartão. Clique em Salvar.',
          'Pronto: os produtos do Mercado Livre que você já tem e os que colocar depois vão com a sua etiqueta.',
        ],
      },
      {
        title: 'Coloque os produtos na loja',
        body: [
          'Em Produtos, cole o endereço do produto do Mercado Livre (pode ser o da barra do navegador). Para muitos de uma vez, use a aba Vários links na loja: um link por linha.',
          'Se o nome ou o preço não vierem sozinhos, é só digitar (na aba Vários links, pelo botão Completar).',
        ],
      },
      {
        title: 'Cadastre como você quer receber',
        body: ['No painel de afiliados do Mercado Livre, preencha os dados para receber. As comissões caem na sua conta do Mercado Pago.'],
      },
    ],
    after: [
      'Cada produto do Mercado Livre na sua loja abre com o seu link, e a venda conta para você.',
      'Os cliques aparecem no painel da Domu Sales.',
      'As vendas e comissões você vê nas Métricas do painel de afiliados do Mercado Livre: o Mercado Livre ainda não deixa outros sistemas lerem esses dados. Se quiser tudo num lugar só, lance a venda em Vendas.',
    ],
  },
];

export const guideBySlug = (slug: string) => GUIDES.find((g) => g.slug === slug);
export const guideFor = (channel: string) => GUIDES.find((g) => g.channel === channel);
