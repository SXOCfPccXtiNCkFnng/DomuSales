/**
 * Conteúdo da tela "Comece a vender" (/painel/comece): o passo a passo, as aulas de venda,
 * os tutoriais da plataforma (com vídeo sem som em public/tutoriais) e os cursos gratuitos.
 * Texto escrito para quem nunca vendeu: direto, sem promessa de ganho.
 */

export type JourneyCheck = 'store_live' | 'products_12' | 'program' | 'first_click' | 'first_sale' | 'manual';

export type JourneyStep = {
  id: string;
  title: string;
  text: string;
  /** Como o passo é marcado: sozinho pelos números da conta ou pela pessoa ("Já fiz"). */
  check: JourneyCheck;
  action: { label: string; href: string };
};

export const JOURNEY: JourneyStep[] = [
  {
    id: 'programa',
    title: 'Conecte os seus programas de afiliado',
    text: 'Faça isto antes de montar a loja: é o que faz a comissão de cada venda ser sua desde o primeiro clique. Shopee, Mercado Livre e Amazon têm um guia passo a passo.',
    check: 'program',
    action: { label: 'Abrir Programas', href: '/painel/programas' },
  },
  {
    id: 'loja',
    title: 'Crie a sua loja e coloque no ar',
    text: 'Nome, endereço, produtos e visual. Leva uns 10 minutos e dá para mudar tudo depois. Vende algo em mãos? Cadastre em "Produto seu".',
    check: 'store_live',
    action: { label: 'Criar loja', href: '/painel/lojas/nova' },
  },
  {
    id: 'produtos',
    title: 'Chegue a 12 produtos',
    text: 'Com poucos produtos a loja parece vazia. Comece com 12 a 30 do mesmo assunto, todos com foto. Com os programas conectados, eles já entram com o seu ID de afiliado.',
    check: 'products_12',
    action: { label: 'Escolher produtos', href: '/painel/produtos' },
  },
  {
    id: 'bio',
    title: 'Coloque o link da loja na bio',
    text: 'Instagram, TikTok e o status do WhatsApp. Em "Divulgar" você copia o link, os textos prontos e o QR code.',
    check: 'manual',
    action: { label: 'Abrir Divulgar', href: '/painel/lojas' },
  },
  {
    id: 'grupo',
    title: 'Monte o seu grupo de achadinhos',
    text: 'Um grupo no WhatsApp com quem gosta das suas indicações. O post pronto sai em Disparos.',
    check: 'manual',
    action: { label: 'Montar o post do grupo', href: '/painel/disparos' },
  },
  {
    id: 'clique',
    title: 'Receba o primeiro clique',
    text: 'Quando alguém abre um produto pela sua loja, o clique aparece no painel. É o sinal de que a divulgação chegou.',
    check: 'first_click',
    action: { label: 'Ver o painel', href: '/painel' },
  },
  {
    id: 'venda',
    title: 'Faça a primeira venda',
    text: 'Conectado ao programa, a venda aparece sozinha. Venda de produto seu ou presencial você lança em Vendas.',
    check: 'first_sale',
    action: { label: 'Abrir Vendas', href: '/painel/vendas' },
  },
];

export type Lesson = {
  id: string;
  title: string;
  summary: string;
  minutes: number;
  blocks: { title: string; points: string[] }[];
  /** Ideia prática para fazer hoje. */
  todo: string;
};

export const LESSONS: Lesson[] = [
  {
    id: 'o-que-vender',
    title: 'O que vender',
    summary: 'Como escolher o assunto da loja e os produtos que têm mais chance de vender.',
    minutes: 4,
    blocks: [
      {
        title: 'Escolha um assunto (nicho)',
        points: [
          'Loja de um assunto só vende mais que loja de tudo: quem entra sabe o que vai achar.',
          'Bons começos: casa e cozinha, beleza, moda, maternidade, pets, academia, tecnologia barata, papelaria.',
          'Prefira um assunto que você usa ou entende. Fica mais fácil falar dos produtos com verdade.',
        ],
      },
      {
        title: 'Como saber se um produto é bom',
        points: [
          'Muitas vendas e nota alta na loja parceira (4,5 ou mais). Em Produtos → Em alta você vê os mais vendidos da Shopee.',
          'Preço entre R$ 20 e R$ 150 vende mais por impulso. Produto caro precisa de mais confiança.',
          'Olhe o ganho por venda, não só a porcentagem: 10% de R$ 200 é mais que 20% de R$ 30.',
          'Produto que resolve um problema ou dá vontade na hora ("achadinho") é o mais fácil de divulgar.',
        ],
      },
      {
        title: 'Quantos produtos colocar',
        points: [
          'Comece com 12 a 30. Menos que isso a loja parece vazia; muito mais fica difícil de divulgar.',
          'Toda semana troque os que ninguém clica por novos. O painel mostra os mais clicados.',
          'Se você tem produtos em mãos, coloque também: eles aparecem como "Pronta entrega" e o pedido vai pelo seu WhatsApp.',
        ],
      },
    ],
    todo: 'Abra Produtos → Em alta, filtre pelo seu assunto e salve 12 produtos com nota alta e muitas vendas.',
  },
  {
    id: 'onde-vender',
    title: 'Onde divulgar',
    summary: 'As redes que mais funcionam para quem começa e por qual começar.',
    minutes: 4,
    blocks: [
      {
        title: 'Comece por uma ou duas redes',
        points: [
          'Melhor fazer bem em uma rede do que pouco em cinco. Escolha onde o seu público já está.',
          'Instagram: link na bio, stories todo dia e reels mostrando os produtos.',
          'TikTok: vídeos curtos de "achadinho" alcançam gente nova mesmo com poucos seguidores.',
          'WhatsApp: status para quem já tem o seu número e um grupo de achadinhos para quem gosta das suas indicações.',
        ],
      },
      {
        title: 'Outras opções que funcionam',
        points: [
          'Pinterest: ótimo para casa, moda, beleza e festa. Cada foto leva para a sua loja por anos.',
          'YouTube Shorts e Kwai: o mesmo vídeo do TikTok, sem trabalho a mais.',
          'Grupos de Facebook do seu assunto: leia as regras antes; muitos proíbem link.',
        ],
      },
      {
        title: 'Conta pessoal ou nova?',
        points: [
          'Começar pelo seu perfil pessoal é mais rápido: amigos e família já confiam em você.',
          'Se quiser separar, crie uma conta só da loja com o mesmo nome dela, foto bonita e o link na bio.',
          'No Instagram e no TikTok, use conta comercial/criador: dá acesso aos números das postagens.',
        ],
      },
    ],
    todo: 'Escolha 1 ou 2 redes, coloque o link da loja na bio e poste no status do WhatsApp hoje.',
  },
  {
    id: 'como-divulgar',
    title: 'Como divulgar',
    summary: 'O que postar, como escrever e com que frequência.',
    minutes: 5,
    blocks: [
      {
        title: 'O que postar (ideias que funcionam)',
        points: [
          '"Achadinho do dia": um produto, foto ou vídeo, preço e por que vale a pena.',
          'Listas: "5 achados até R$ 50", "o que eu levaria para a praia", "kit para quem vai morar sozinho".',
          'Mostrando o uso: o produto funcionando em 10 segundos convence mais que qualquer texto.',
          'Comparativo: "barato x caro", "antes e depois".',
          'Promoção com data: "baixou hoje", "último dia do cupom". Urgência faz clicar.',
        ],
      },
      {
        title: 'Como escrever',
        points: [
          'Comece pelo benefício, não pelo nome: "Acaba com a bagunça da pia" vende mais que "Organizador de cozinha".',
          'Diga o preço. Quem vê o preço e clica já está querendo comprar.',
          'Termine com um pedido claro: "link na bio", "toca no link do status", "chama no WhatsApp".',
          'Seja verdadeiro. Se não usou, diga "achei esse e tem ótimas avaliações", não "eu uso todo dia".',
        ],
      },
      {
        title: 'Frequência',
        points: [
          'Status do WhatsApp e stories: todo dia, de 3 a 5 produtos.',
          'Reels/TikTok: de 3 a 5 vídeos por semana. Constância conta mais que vídeo perfeito.',
          'Grupo de achadinhos: de 1 a 3 posts por dia, sempre no mesmo horário.',
        ],
      },
    ],
    todo: 'Grave um vídeo de 10 segundos mostrando um produto em uso (ou use os Vídeos com IA) e poste com o preço.',
  },
  {
    id: 'rotina',
    title: 'Rotina de 30 minutos por dia',
    summary: 'Um roteiro simples para não ficar perdido.',
    minutes: 3,
    blocks: [
      {
        title: 'Todo dia',
        points: [
          '10 min: escolher de 3 a 5 produtos (Em alta, ofertas do dia, os mais clicados da sua loja).',
          '10 min: postar no status, nos stories e no grupo (o post do grupo sai pronto em Disparos).',
          '10 min: responder quem perguntou. Resposta rápida vende.',
        ],
      },
      {
        title: 'Uma vez por semana',
        points: [
          'Olhar o painel: quais produtos tiveram mais cliques e quais ninguém abriu.',
          'Trocar os produtos parados por novos e ler as Dicas da IA.',
          'Gravar de 3 a 5 vídeos de uma vez para postar na semana.',
        ],
      },
    ],
    todo: 'Separe um horário fixo do dia para a loja, como depois do almoço, e cumpra por 2 semanas.',
  },
  {
    id: 'regras',
    title: 'Regras e erros comuns',
    summary: 'O que evitar para não perder a conta nem a confiança de quem compra.',
    minutes: 3,
    blocks: [
      {
        title: 'Não faça',
        points: [
          'Mandar mensagem para quem não pediu (lista comprada, grupos alheios). O WhatsApp bloqueia o número.',
          'Prometer o que o produto não faz ou inventar depoimento.',
          'Usar a marca da Shopee, do Mercado Livre ou da Amazon como se a loja fosse deles.',
          'Comprar seguidores: não compram nada e derrubam o alcance.',
        ],
      },
      {
        title: 'Faça',
        points: [
          'Avise que ganha comissão (#publi ou "link de afiliado"). É o que pede o CONAR e passa confiança.',
          'Confira o preço antes de postar: preço muda rápido nas lojas parceiras.',
          'Leia as regras de cada programa de afiliado (em Programas há o link do guia de cada um).',
          'Tenha paciência: as primeiras vendas costumam levar algumas semanas de postagem constante.',
        ],
      },
    ],
    todo: 'Coloque "Posso ganhar comissão pelos links" na bio e use #publi nos posts.',
  },
  {
    id: 'loja-fisica',
    title: 'Se você já vende pessoalmente',
    summary: 'Loja física, feira, encomenda ou revenda: como levar o que você tem em mãos para a loja online.',
    minutes: 4,
    blocks: [
      {
        title: 'Cadastre os produtos que você tem',
        points: [
          'Não precisa estar no Mercado Livre nem na Shopee: na criação ou edição da loja, use a aba "Produto seu" e escreva o nome e o preço.',
          'Toque no quadradinho ao lado do produto para pôr a foto. Foto clara, com fundo limpo, vende mais.',
          'Na loja ele aparece com "Pronta entrega" e o botão "Adicionar ao pedido".',
          'Dá para misturar: produtos seus e produtos das lojas parceiras na mesma loja.',
        ],
      },
      {
        title: 'Como chega o pedido',
        points: [
          'O cliente monta o pedido na loja e toca em "Enviar pedido": abre o WhatsApp da loja com a lista e o total já escritos.',
          'Por isso o WhatsApp da loja é obrigatório quando há produto seu.',
          'Pagamento e entrega você combina com o cliente na conversa, do jeito que já faz hoje.',
        ],
      },
      {
        title: 'Anote as vendas no painel',
        points: [
          'Em Vendas, lance cada venda: "Pessoalmente" (no balcão, na feira) ou "Pedido no WhatsApp da loja".',
          'Assim o painel mostra tudo junto: o que você vende em mãos e as comissões das lojas parceiras.',
          'Tem loja no Mercado Livre ou na Shopee? Em breve dá para conectar, e os anúncios e as vendas de lá entram sozinhos.',
        ],
      },
      {
        title: 'Leve os clientes de sempre para a loja',
        points: [
          'Imprima o QR code da loja (em Divulgar) e deixe no balcão, na sacola ou no cartão.',
          'Mande o link para quem já compra de você: assim a pessoa vê tudo o que você tem, a qualquer hora.',
        ],
      },
    ],
    todo: 'Cadastre 5 produtos que você tem em mãos, com foto, e deixe o QR code da loja onde você atende.',
  },
];

export type Tutorial = {
  id: string;
  title: string;
  text: string;
  /** Vídeo sem som em public/tutoriais/<id>.mp4 (e a capa <id>.jpg). Sem vídeo, mostra um quadro "Em breve". */
  video?: string;
  steps: string[];
  href: string;
  /** Plano mínimo que libera a ferramenta (sem isso: todos os planos). */
  plan?: 'ESSENCIAL' | 'PRO';
  /** Fica no grupo "Para quem vende pessoalmente". */
  inPerson?: boolean;
  /** Depende da conexão com a loja do vendedor (ML/Shopee): sem o app liberado, aparece como "Em breve". */
  seller?: boolean;
};

export const TUTORIALS: Tutorial[] = [
  {
    id: 'programas',
    title: 'Conectar os programas',
    text: 'Para a comissão ser sua: Shopee, Mercado Livre e Amazon.',
    video: '/tutoriais/programas.mp4',
    steps: [
      'Abra Programas.',
      'No cartão do programa, siga o guia "Como conectar".',
      'Cole o link, o ID ou as chaves que o guia mostra.',
      'Pronto: os links da sua loja passam a levar o seu ID de afiliado.',
    ],
    href: '/painel/programas',
  },
  {
    id: 'criar-loja',
    title: 'Criar a sua loja',
    text: 'Os 4 passos da criação, do nome até colocar no ar.',
    video: '/tutoriais/criar-loja.mp4',
    steps: [
      'Em Minhas lojas, clique em "Criar loja".',
      'Escreva o nome. O endereço da loja é criado sozinho.',
      'Escolha os produtos: cole links ou pegue em Meus produtos.',
      'Escolha o visual e os textos (a IA escreve para você).',
      'Coloque o WhatsApp e clique em "Colocar loja no ar".',
    ],
    href: '/painel/lojas/nova',
  },
  {
    id: 'produtos',
    title: 'Achar e salvar produtos',
    text: 'Em alta, filtros e "Salvar em Meus produtos".',
    video: '/tutoriais/produtos.mp4',
    steps: [
      'Abra Produtos e vá em "Em alta".',
      'Busque pelo seu assunto e ordene por mais vendidos ou maior ganho.',
      'Clique no produto para ver os detalhes.',
      'Use "Salvar em Meus produtos" e depois coloque na loja de uma vez.',
    ],
    href: '/painel/produtos',
  },
  {
    id: 'produto-seu',
    title: 'Cadastrar um produto seu',
    text: 'O que você tem em mãos, mesmo sem anúncio em lugar nenhum.',
    video: '/tutoriais/produto-seu.mp4',
    steps: [
      'Na criação ou edição da loja, vá ao passo Produtos e abra "Produto seu".',
      'Escreva o nome e o preço e clique em "Adicionar produto seu".',
      'Toque no quadradinho ao lado do produto para colocar a foto.',
      'Na loja o cliente monta o pedido, e ele chega no WhatsApp da loja com a lista e o total.',
    ],
    href: '/painel/lojas',
    inPerson: true,
  },
  {
    id: 'venda-presencial',
    title: 'Lançar venda presencial ou do WhatsApp',
    text: 'Para o painel mostrar tudo o que você vende, não só as comissões.',
    video: '/tutoriais/venda-presencial.mp4',
    steps: [
      'Abra Vendas.',
      'Escolha "Pessoalmente" ou "Pedido no WhatsApp da loja".',
      'Escreva o que vendeu e o valor e clique em "Lançar".',
      'A venda entra no painel junto com as outras. Lançou errado? Dá para apagar.',
    ],
    href: '/painel/vendas',
    inPerson: true,
  },
  {
    id: 'loja-vendedor',
    title: 'Conectar a sua loja do Mercado Livre ou da Shopee',
    text: 'Para quem já vende por lá: anúncios, preços e vendas entram sozinhos.',
    steps: [
      'Abra Produtos e escolha "Minha loja no ML" ou "Minha loja na Shopee".',
      'Clique em "Conectar" e entre com a sua conta de vendedor.',
      'Os seus anúncios aparecem na lista. Use "Colocar na loja" nos que quiser.',
      'As vendas de lá entram no painel sozinhas, com o valor inteiro (não é comissão).',
    ],
    href: '/painel/produtos?origem=ml',
    inPerson: true,
    seller: true,
  },
  {
    id: 'divulgar',
    title: 'Divulgar a loja',
    text: 'Link, textos prontos para a bio e o QR code.',
    video: '/tutoriais/divulgar.mp4',
    steps: ['Em Minhas lojas, clique em "Divulgar" na loja.', 'Copie o link e os textos prontos para a bio, o status e as legendas.', 'Baixe o QR code para imprimir ou mandar.'],
    href: '/painel/lojas',
  },
  {
    id: 'vendas',
    title: 'Acompanhar cliques e vendas',
    text: 'O painel, os mais clicados e como lançar uma venda.',
    video: '/tutoriais/vendas.mp4',
    steps: [
      'No Painel você vê visitas, cliques e vendas de todos os programas.',
      'Troque o período e veja os produtos mais clicados.',
      'Em Vendas ficam todas as vendas, de cada programa.',
    ],
    href: '/painel',
  },
  {
    id: 'google',
    title: 'A loja no Google',
    text: 'A nota do Google e o que fazer para melhorar.',
    video: '/tutoriais/google.mp4',
    steps: ['Abra Loja no Google e escolha a loja.', 'Veja a nota no celular e no computador.', 'Siga as dicas: cada uma tem um botão que leva direto para arrumar.'],
    href: '/painel/google',
  },
  {
    id: 'grupo',
    title: 'Post para o grupo de achadinhos',
    text: 'Escolha os produtos e copie o post pronto.',
    video: '/tutoriais/grupo.mp4',
    steps: ['Abra Disparos e vá até "Grupo de achadinhos".', 'Escolha até 5 produtos.', 'Copie o post ou abra direto no WhatsApp e mande no seu grupo.'],
    href: '/painel/disparos',
  },
  {
    id: 'dicas',
    title: 'Dicas da IA',
    text: 'O que mudar na loja, a partir dos seus números.',
    video: '/tutoriais/dicas.mp4',
    steps: ['Abra Dicas da IA.', 'Leia as dicas da semana, feitas com os números da sua loja.', 'Pergunte o que quiser no campo de perguntas.'],
    href: '/painel/dicas',
  },
  {
    id: 'atendente',
    title: 'Atendente de IA no WhatsApp',
    text: 'Responde os clientes e passa os pedidos para você.',
    video: '/tutoriais/atendente.mp4',
    steps: [
      'Abra Atendente IA e clique em "Conectar WhatsApp".',
      'Na janela da Meta, leia o QR code com o WhatsApp Business. O número continua no seu celular.',
      'Ajuste o jeito de falar e ligue a atendente.',
    ],
    href: '/painel/atendente',
    plan: 'PRO',
  },
  {
    id: 'disparos',
    title: 'Disparos no WhatsApp',
    text: 'Ofertas para quem já conversou com a loja.',
    video: '/tutoriais/disparos.mp4',
    steps: ['Abra Disparos.', 'Escolha a mensagem e preencha com um produto.', 'Mande agora ou agende. Quem pediu para sair fica de fora.'],
    href: '/painel/disparos',
    plan: 'PRO',
  },
  {
    id: 'videos',
    title: 'Vídeos com IA',
    text: 'Um vídeo seu mostrando o produto, a partir de uma foto.',
    video: '/tutoriais/videos.mp4',
    steps: [
      'Abra Vídeos com IA e escolha o produto.',
      'Mande uma foto sua e escolha o tipo de vídeo.',
      'A IA escreve o roteiro e cria o vídeo. Baixe e poste com a legenda pronta.',
    ],
    href: '/painel/videos',
    plan: 'ESSENCIAL',
  },
];

/** Vídeo da aula completa (sem som, com textos na tela). */
export const SALES_VIDEO = { src: '/tutoriais/aprenda-a-vender.mp4', poster: '/tutoriais/aprenda-a-vender.jpg' };

export type Course = { title: string; by: string; text: string; href: string; tag: string };

/** Cursos e guias gratuitos e oficiais (conferidos em dez/2026). Nada pago. */
export const COURSES: Course[] = [
  {
    title: 'Como vender pela internet',
    by: 'Sebrae',
    text: 'Curso online gratuito sobre marketplaces, redes sociais e WhatsApp. Na página de cursos, busque por "Como vender pela internet".',
    href: 'https://sebrae.com.br/sites/PortalSebrae/cursosonline',
    tag: 'Vendas online',
  },
  {
    title: 'Cursos rápidos pelo WhatsApp',
    by: 'Sebrae',
    text: 'Aulas curtas no próprio WhatsApp sobre vender mais e presença digital.',
    href: 'https://agenciasebrae.com.br/cultura-empreendedora/cursos-gratuitos-do-sebrae-via-whatsapp-ajudam-pequenos-negocios-a-vender-mais-e-fortalecer-presenca-digital/',
    tag: 'Redes sociais',
  },
  {
    title: 'Hotmart Academy: Primeiros Passos',
    by: 'Hotmart',
    text: 'Trilha gratuita para quem começa do zero como afiliado no mercado digital.',
    href: 'https://help.hotmart.com/pt-br/article/27185389447565/o-que-e-o-hotmart-academy-',
    tag: 'Afiliados',
  },
  {
    title: 'Comece a recomendar',
    by: 'Mercado Livre',
    text: 'Página oficial do programa: como gerar os links e acompanhar os ganhos.',
    href: 'https://www.mercadolivre.com.br/l/comece-a-recomendar',
    tag: 'Afiliados',
  },
  {
    title: 'Programa de Afiliados Shopee',
    by: 'Shopee',
    text: 'Guia oficial do programa: como entrar, como funciona a comissão e as regras.',
    href: 'https://shopee.com.br/blog/programa-de-afiliados-shopee/',
    tag: 'Afiliados',
  },
];
