/**
 * Todos os programas de afiliados e canais de venda do Domu Sales, num lugar só.
 *
 * - `domains`: de onde vem o link colado pelo afiliado (detecção automática).
 * - `sync`: 'api' quando o programa tem API/postback para puxar vendas e comissões
 *   sozinho (integração a construir, uma por vez); 'link' quando, por enquanto,
 *   o afiliado só cola o link e lança as vendas.
 *
 * Todo canal funciona desde o primeiro dia colando o link. Para adicionar um
 * programa novo basta incluir uma linha aqui.
 */

export type ChannelGroup = 'MARKETPLACE' | 'REDE' | 'DIGITAL' | 'VENDA_DIRETA' | 'PROPRIO';

export const CHANNEL_GROUPS: { id: ChannelGroup; label: string; hint: string }[] = [
  { id: 'MARKETPLACE', label: 'Lojas e marketplaces', hint: 'Produto físico, quem entrega é a loja.' },
  { id: 'REDE', label: 'Redes de afiliados', hint: 'Uma conta dá acesso a dezenas de lojas.' },
  { id: 'DIGITAL', label: 'Produtos digitais', hint: 'Cursos, e-books e assinaturas, com comissão alta.' },
  { id: 'VENDA_DIRETA', label: 'Venda direta e beleza', hint: 'Para revendedoras que vendem online e pessoalmente.' },
  { id: 'PROPRIO', label: 'Suas vendas', hint: 'Seus produtos com estoque e o que você vende pessoalmente.' },
];

export type ChannelDef = {
  id: string;
  label: string;
  color: string;
  group: ChannelGroup;
  domains: string[];
  sync: 'api' | 'link';
  /** Um dos programas mais conhecidos: é o que aparece na página inicial. */
  featured?: boolean;
  /** Ícone oficial do programa em public/logos (o site de cada um). */
  logo?: string;
  /** Fundo do quadrado do logo quando a marca é branca. */
  logoBg?: string;
  /** Versão do ícone que ocupa o quadro todo com a cor da marca (quando o arquivo do logo tem fundo branco ou transparente). */
  badge?: string;
  /** Página oficial para se cadastrar como afiliado (abre em nova guia). */
  affiliateUrl?: string;
  /** Passos curtos para a pessoa se cadastrar e trazer o link para cá. */
  affiliateSteps?: string[];
};

export const CHANNELS = [
  // Lojas e marketplaces
  {
    id: 'SHOPEE',
    label: 'Shopee',
    color: '#EE4D2D',
    featured: true,
    logo: '/logos/SHOPEE.png',
    badge: '/logos/SHOPEE-cor.png',
    group: 'MARKETPLACE',
    domains: ['shopee.com.br', 'shp.ee'],
    sync: 'api',
    affiliateUrl: 'https://affiliate.shopee.com.br/',
    affiliateSteps: [
      'Entre no Portal de Afiliados da Shopee e faça a inscrição',
      'Espere a aprovação (até cerca de 3 dias úteis)',
      'Ligue a Shopee aqui: na integração, os produtos em alta entram sozinhos',
    ],
  },
  {
    id: 'MERCADO_LIVRE',
    label: 'Mercado Livre',
    color: '#FFE600',
    featured: true,
    logo: '/logos/MERCADO_LIVRE.png',
    group: 'MARKETPLACE',
    domains: ['mercadolivre.com.br', 'mercadolibre.com', 'meli.la'],
    sync: 'link',
    affiliateUrl: 'https://www.mercadolivre.com.br/l/afiliados-home',
    affiliateSteps: [
      'Abra Afiliados e Criadores no Mercado Livre',
      'Aceite o programa com a sua conta',
      'Gere um link de qualquer produto (botão Compartilhar) e cole aqui: a sua etiqueta vai para todos os produtos do ML da loja',
    ],
  },
  {
    id: 'AMAZON',
    label: 'Amazon',
    color: '#FF9900',
    featured: true,
    logo: '/logos/AMAZON.png',
    group: 'MARKETPLACE',
    domains: ['amazon.com.br', 'amazon.com', 'amzn.to', 'link.amazon', 'a.co', 'amzlink.to'],
    sync: 'api',
    affiliateUrl: 'https://associados.amazon.com.br/',
    affiliateSteps: [
      'Cadastre-se no Portal de Associados da Amazon',
      'Informe o site ou a rede onde você divulga',
      'Ligue a Amazon aqui e cole a sua tag (ex.: sualoja-20): todo link da Amazon sai com ela',
    ],
  },
  {
    id: 'MAGALU',
    label: 'Magalu',
    color: '#0086FF',
    featured: true,
    logo: '/logos/MAGALU.png',
    badge: '/logos/MAGALU-cor.png',
    group: 'MARKETPLACE',
    domains: ['magazineluiza.com.br', 'magazinevoce.com.br', 'magalu.com'],
    sync: 'link',
    affiliateUrl: 'https://www.parceiromagalu.com.br/',
    affiliateSteps: [
      'Entre no Parceiro Magalu e escolha a opção de renda extra',
      'Crie sua loja virtual Magalu (é grátis)',
      'Por enquanto cole o link do produto; a conexão automática entra depois',
    ],
  },
  {
    id: 'ALIEXPRESS',
    label: 'AliExpress',
    color: '#E62E04',
    logo: '/logos/ALIEXPRESS.png',
    group: 'MARKETPLACE',
    domains: ['aliexpress.com', 'aliexpress.us'],
    sync: 'api',
    affiliateUrl: 'https://portals.aliexpress.com/',
  },
  {
    id: 'SHEIN',
    label: 'Shein',
    color: '#222222',
    featured: true,
    logo: '/logos/SHEIN.png',
    group: 'MARKETPLACE',
    domains: ['shein.com', 'shein.com.br'],
    sync: 'link',
    affiliateUrl: 'https://br.shein.com/affiliate-a-427.html',
    affiliateSteps: ['Abra a página de afiliados da Shein', 'Faça o cadastro no programa', 'Por enquanto cole o link; a conexão automática entra depois'],
  },
  {
    id: 'TEMU',
    label: 'Temu',
    color: '#FB7701',
    logo: '/logos/TEMU.png',
    group: 'MARKETPLACE',
    domains: ['temu.com'],
    sync: 'link',
    affiliateUrl: 'https://www.temu.com/affiliate.html',
  },
  {
    id: 'TIKTOK_SHOP',
    label: 'TikTok Shop',
    color: '#FE2C55',
    featured: true,
    logo: '/logos/TIKTOK_SHOP.svg',
    badge: '/logos/TIKTOK_SHOP-cor.png',
    group: 'MARKETPLACE',
    domains: ['tiktok.com', 'shop.tiktok.com'],
    sync: 'link',
    affiliateUrl: 'https://affiliate.tiktok.com/',
    affiliateSteps: [
      'Entre no TikTok Shop Affiliate com a conta de criador',
      'Peça para participar do programa de afiliados',
      'Por enquanto cole o link do produto em Produtos; a conexão direta com a TikTok Shop está chegando',
    ],
  },
  // Redes de afiliados
  {
    id: 'AWIN',
    label: 'Awin',
    color: '#F26B21',
    logo: '/logos/AWIN.png',
    group: 'REDE',
    domains: ['awin1.com', 'tidd.ly', 'awin.com'],
    sync: 'api',
    affiliateUrl: 'https://www.awin.com/br/publisher',
  },
  {
    id: 'RAKUTEN',
    label: 'Rakuten',
    color: '#BF0000',
    logo: '/logos/RAKUTEN.png',
    group: 'REDE',
    domains: ['linksynergy.com', 'rakutenadvertising.com'],
    sync: 'api',
    affiliateUrl: 'https://rakutenadvertising.com/pt-br/',
  },
  { id: 'LOMADEE', label: 'Lomadee', color: '#5BB04B', logo: '/logos/LOMADEE.svg', group: 'REDE', domains: ['lomadee.com'], sync: 'api', affiliateUrl: 'https://www.lomadee.com/' },
  {
    id: 'AFILIO',
    label: 'Afilio',
    color: '#0098D8',
    logo: '/logos/AFILIO.svg',
    group: 'REDE',
    domains: ['afilio.com.br'],
    sync: 'link',
    affiliateUrl: 'https://www.afilio.com.br/',
  },
  // Produtos digitais
  {
    id: 'HOTMART',
    label: 'Hotmart',
    color: '#F5A524',
    featured: true,
    logo: '/logos/HOTMART.png',
    badge: '/logos/HOTMART-cor.png',
    group: 'DIGITAL',
    domains: ['hotmart.com', 'hotmart.com.br'],
    sync: 'api',
    affiliateUrl: 'https://signup.hotmart.com/pt-br/afiliado-novo',
    affiliateSteps: [
      'Crie sua conta de afiliado na Hotmart',
      'Escolha produtos abertos para afiliação',
      'Quando a API estiver ligada, a vitrine pode puxar os produtos da sua conta',
    ],
  },
  {
    id: 'KIWIFY',
    label: 'Kiwify',
    color: '#00B86B',
    logo: '/logos/KIWIFY.png',
    group: 'DIGITAL',
    domains: ['kiwify.com.br', 'kiwify.app'],
    sync: 'api',
    affiliateUrl: 'https://dashboard.kiwify.com.br/login',
  },
  { id: 'EDUZZ', label: 'Eduzz', color: '#1B3A8C', logo: '/logos/EDUZZ.png', group: 'DIGITAL', domains: ['eduzz.com'], sync: 'api', affiliateUrl: 'https://eduzz.com/' },
  {
    id: 'MONETIZZE',
    label: 'Monetizze',
    color: '#1E88E5',
    logo: '/logos/MONETIZZE.png',
    logoBg: '#1E88E5',
    group: 'DIGITAL',
    domains: ['monetizze.com.br'],
    sync: 'api',
    affiliateUrl: 'https://app.monetizze.com.br/',
  },
  {
    id: 'BRAIP',
    label: 'Braip',
    color: '#14B8A6',
    logo: '/logos/BRAIP.png',
    group: 'DIGITAL',
    domains: ['braip.com', 'braip.co'],
    sync: 'api',
    affiliateUrl: 'https://ev.braip.com/',
  },
  // Venda direta e beleza
  {
    id: 'NATURA',
    label: 'Natura',
    color: '#F28C00',
    logo: '/logos/NATURA.png',
    group: 'VENDA_DIRETA',
    domains: ['natura.com.br', 'natura.net'],
    sync: 'link',
    affiliateUrl: 'https://www.natura.com.br/',
  },
  {
    id: 'BOTICARIO',
    label: 'O Boticário',
    color: '#006E4E',
    logo: '/logos/BOTICARIO.png',
    group: 'VENDA_DIRETA',
    domains: ['boticario.com.br'],
    sync: 'link',
    affiliateUrl: 'https://www.boticario.com.br/',
  },
  { id: 'AVON', label: 'Avon', color: '#E6007E', logo: '/logos/AVON.png', group: 'VENDA_DIRETA', domains: ['avon.com.br'], sync: 'link', affiliateUrl: 'https://www.avon.com.br/' },
  // Suas vendas
  { id: 'ESTOQUE_PROPRIO', label: 'Seus produtos', color: '#0B0C10', group: 'PROPRIO', domains: [], sync: 'link' },
  { id: 'PRESENCIAL', label: 'Presencial', color: '#0560F0', group: 'PROPRIO', domains: [], sync: 'link' },
  // Anúncios da própria conta de vendedor no Mercado Livre (login oficial do ML, lib/mercadolivre). O nome aparece para o cliente da loja, por isso só "Mercado Livre". Sem domínio: link colado do ML continua sendo afiliado.
  { id: 'ML_LOJA', label: 'Mercado Livre', color: '#FFE600', logo: '/logos/MERCADO_LIVRE.png', group: 'PROPRIO', domains: [], sync: 'api' },
  // Mesma ideia para a loja de vendedor na Shopee (Open Platform, lib/shopee/seller.ts). Link colado da Shopee continua sendo afiliado.
  { id: 'SHOPEE_LOJA', label: 'Shopee', color: '#EE4D2D', logo: '/logos/SHOPEE.png', badge: '/logos/SHOPEE-cor.png', group: 'PROPRIO', domains: [], sync: 'api' },
  { id: 'OUTRO', label: 'Outra loja', color: '#94A3B8', group: 'PROPRIO', domains: [], sync: 'link' },
] as const satisfies readonly ChannelDef[];

export type Channel = (typeof CHANNELS)[number]['id'];

export const CHANNEL_IDS = CHANNELS.map((c) => c.id) as Channel[];

export const CHANNEL_LABELS = Object.fromEntries(CHANNELS.map((c) => [c.id, c.label])) as Record<Channel, string>;

export const CHANNEL_COLORS = Object.fromEntries(CHANNELS.map((c) => [c.id, c.color])) as Record<Channel, string>;

export function channelDef(id: Channel): ChannelDef {
  return CHANNELS.find((c) => c.id === id) as ChannelDef;
}

export function channelsOf(group: ChannelGroup): ChannelDef[] {
  return (CHANNELS as readonly ChannelDef[]).filter((c) => c.group === group);
}

/** Os programas mais conhecidos, que a página inicial mostra (os outros funcionam igual, colando o link). */
export const FEATURED_PROGRAMS: ChannelDef[] = (CHANNELS as readonly ChannelDef[]).filter((c) => c.featured);

/**
 * Programas com ligação direta, os únicos na tela Programas (decisão do Alan, dez/2026). Os outros
 * (Hotmart, Magalu, Shein...) seguem entrando pelo link colado em Produtos, e as vendas deles são lançadas à mão.
 */
export const DIRECT_PROGRAMS: ChannelDef[] = (['SHOPEE', 'MERCADO_LIVRE', 'AMAZON', 'TIKTOK_SHOP'] as Channel[]).map(channelDef);

/** Programas de afiliados (tudo menos as vendas próprias). */
export const AFFILIATE_PROGRAMS: ChannelDef[] = (CHANNELS as readonly ChannelDef[]).filter((c) => c.group !== 'PROPRIO');

/**
 * Descobre o programa pelo link colado. Links curtos de redes (ex.: s.click.aliexpress.com,
 * go.hotmart.com) caem no domínio pai. Link de loja desconhecida vira OUTRO;
 * texto que não é link volta null.
 */
export function detectChannel(raw: string): Channel | null {
  let host: string;
  try {
    const url = new URL(raw.trim());
    if (url.protocol !== 'https:' && url.protocol !== 'http:') return null;
    host = url.hostname.toLowerCase().replace(/^www\./, '');
  } catch {
    return null;
  }
  for (const c of CHANNELS as readonly ChannelDef[]) {
    if (c.domains.some((d) => host === d || host.endsWith(`.${d}`))) return c.id as Channel;
  }
  return 'OUTRO';
}
