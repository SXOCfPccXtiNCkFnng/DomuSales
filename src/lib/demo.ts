/**
 * Dados de exemplo do painel e da loja de demonstração, até o Supabase ser
 * ligado. Tudo aqui é ilustrativo: nomes, preços e números não são reais.
 */

import type { Channel } from './channels';

export { CHANNEL_COLORS, CHANNEL_LABELS, type Channel } from './channels';

/** Canais que aparecem nos gráficos da demonstração (os que têm venda na semana). */
export const DEMO_CHANNELS: Channel[] = ['SHOPEE', 'MERCADO_LIVRE', 'AMAZON', 'HOTMART', 'TIKTOK_SHOP', 'PRESENCIAL'];

export type Product = {
  id: string;
  title: string;
  price: number;
  oldPrice?: number;
  channel: Channel;
  category: string;
  commissionPct: number;
  /** Foto do produto (na demonstração, fotos livres do Wikimedia Commons em public/produtos). */
  image: string;
  tint: string;
  clicks7d: number;
  sales7d: number;
  url: string;
  /** Descrição escrita pela IA (lib/ai/describe.ts), para a página do produto e o Google. */
  description?: string;
  /** Id do produto no programa (Shopee: "loja:item"), para preço e vendas automáticos. */
  externalId?: string;
  /** Loja que vende no programa (Shopee: nome da loja), para os detalhes do Em alta. */
  seller?: string;
};

export const DEMO_PRODUCTS: Product[] = [
  {
    id: 'p1',
    title: 'Fone de ouvido sem fio over-ear',
    price: 189.9,
    oldPrice: 249.9,
    channel: 'SHOPEE',
    category: 'Eletrônicos',
    commissionPct: 6,
    image: '/produtos/fone.webp',
    tint: '#2A2420',
    clicks7d: 688,
    sales7d: 14,
    url: '#',
  },
  {
    id: 'p2',
    title: 'Relógio inteligente com GPS',
    price: 349,
    oldPrice: 429,
    channel: 'AMAZON',
    category: 'Eletrônicos',
    commissionPct: 5,
    image: '/produtos/relogio.webp',
    tint: '#E9E4EC',
    clicks7d: 366,
    sales7d: 8,
    url: '#',
  },
  {
    id: 'p3',
    title: 'Kit de pincéis de maquiagem 12 peças',
    price: 39.9,
    channel: 'SHOPEE',
    category: 'Beleza',
    commissionPct: 10,
    image: '/produtos/pinceis.webp',
    tint: '#1A1A1A',
    clicks7d: 302,
    sales7d: 21,
    url: '#',
  },
  {
    id: 'p4',
    title: 'Luminária de piso minimalista',
    price: 289.9,
    oldPrice: 329.9,
    channel: 'MERCADO_LIVRE',
    category: 'Casa',
    commissionPct: 9,
    image: '/produtos/luminaria.webp',
    tint: '#C9D3C8',
    clicks7d: 951,
    sales7d: 6,
    url: '#',
  },
  {
    id: 'p5',
    title: 'Óculos de sol polarizado',
    price: 79.9,
    channel: 'SHEIN',
    category: 'Moda',
    commissionPct: 9,
    image: '/produtos/oculos.webp',
    tint: '#9FD8E3',
    clicks7d: 240,
    sales7d: 11,
    url: '#',
  },
  {
    id: 'p6',
    title: 'Curso de barista em casa',
    price: 97,
    channel: 'HOTMART',
    category: 'Cursos',
    commissionPct: 40,
    image: '/produtos/barista.webp',
    tint: '#5B3A2A',
    clicks7d: 133,
    sales7d: 4,
    url: '#',
  },
  {
    id: 'p7',
    title: 'Tênis de tricô ultraleve',
    price: 299.9,
    oldPrice: 399.9,
    channel: 'MERCADO_LIVRE',
    category: 'Moda',
    commissionPct: 8,
    image: '/produtos/tenis.webp',
    tint: '#EDEDED',
    clicks7d: 178,
    sales7d: 5,
    url: '#',
  },
  {
    id: 'p8',
    title: 'Hidratante facial de uso diário',
    price: 64.9,
    oldPrice: 79.9,
    channel: 'MAGALU',
    category: 'Beleza',
    commissionPct: 10,
    image: '/produtos/hidratante.webp',
    tint: '#E8DCC8',
    clicks7d: 520,
    sales7d: 17,
    url: '#',
  },
  {
    id: 'p9',
    title: 'Perfume feminino 100 ml',
    price: 149.9,
    channel: 'AMAZON',
    category: 'Beleza',
    commissionPct: 8,
    image: '/produtos/perfume-premium.webp',
    tint: '#2A0A06',
    clicks7d: 412,
    sales7d: 9,
    url: '#',
  },
  {
    id: 'p10',
    title: 'Caderno artesanal A5 capa dura',
    price: 59.9,
    channel: 'ESTOQUE_PROPRIO',
    category: 'Casa',
    commissionPct: 0,
    image: '/produtos/caderno.webp',
    tint: '#F2F2F2',
    clicks7d: 214,
    sales7d: 5,
    url: '#',
  },
  {
    id: 'p11',
    title: 'Batom cremoso com estojo dourado',
    price: 49.9,
    oldPrice: 59.9,
    channel: 'SHOPEE',
    category: 'Beleza',
    commissionPct: 12,
    image: '/produtos/batom.webp',
    tint: '#140806',
    clicks7d: 190,
    sales7d: 6,
    url: '#',
  },
  {
    id: 'p12',
    title: 'Vaso de cerâmica com suculenta',
    price: 39.9,
    channel: 'ESTOQUE_PROPRIO',
    category: 'Casa',
    commissionPct: 0,
    image: '/produtos/suculenta.webp',
    tint: '#B9B2A6',
    clicks7d: 160,
    sales7d: 4,
    url: '#',
  },
];

/** Produto do estoque da própria pessoa (pedido pelo WhatsApp, sem link de loja parceira). */
export const isOwn = (p: Product) => p.channel === 'ESTOQUE_PROPRIO';

/** Produtos em alta das lojas parceiras (vitrine do painel). */
export const TRENDING = DEMO_PRODUCTS.filter((p) => !isOwn(p)).sort((a, b) => b.sales7d - a.sales7d);

export type Store = {
  slug: string;
  name: string;
  tagline: string;
  color: string;
  productIds: string[];
  published: boolean;
  /** WhatsApp que recebe os pedidos dos produtos próprios (só números, com DDI). */
  whatsapp?: string;
  /** Loja de demonstração: mostra a faixa para voltar ao site da Domu Sales. */
  demo?: boolean;
  /** Frase grande do topo (sem ela, o topo mostra o nome da loja). */
  headline?: string;
  /** Texto "sobre a loja". */
  about?: string;
  /** Até 3 destaques curtos. */
  highlights?: { title: string; text: string }[];
  /** Imagem de fundo do topo. */
  heroImage?: string;
  /** Estilo do topo e fonte (look.ts). Sem valor: clássico e moderna. */
  heroStyle?: import('@/lib/store/look').HeroStyle;
  font?: import('@/lib/store/look').StoreFont;
};

export const DEMO_STORES: Store[] = [
  {
    slug: 'achadinhos-da-ana',
    name: 'Achadinhos da Ana',
    tagline: 'Os achados que eu uso em casa e as peças que eu mesma faço.',
    color: '#0560F0',
    productIds: ['p1', 'p2', 'p3', 'p9', 'p4', 'p5', 'p8', 'p11', 'p7', 'p12', 'p10'],
    published: true,
    demo: true,
    headline: 'Os achados que eu uso e indico de verdade',
    about:
      'Eu sou a Ana e criei esta loja para reunir num lugar só o que eu realmente uso em casa. Os produtos das lojas parceiras você compra direto na Shopee, no Mercado Livre e na Amazon. As peças que eu mesma faço saem a pronta entrega, é só me chamar no WhatsApp.',
    highlights: [
      { title: 'Compra nas lojas oficiais', text: 'Você finaliza a compra direto na Shopee, no Mercado Livre e nas outras lojas parceiras.' },
      { title: 'Escolhidos a dedo', text: 'Só entra aqui o que eu usaria ou daria de presente.' },
      { title: 'Pronta entrega', text: 'As peças feitas por mim estão comigo e saem rapidinho.' },
    ],
    heroImage: '/fundos/achados.webp',
  },
  {
    slug: 'beleza-e-cursos',
    name: 'Beleza e Cursos',
    tagline: 'Produtos e cursos de beleza que valem o preço.',
    color: '#E0457B',
    productIds: ['p6', 'p8'],
    published: false,
    demo: true,
  },
];

export function storeBySlug(slug: string): Store | null {
  return DEMO_STORES.find((s) => s.slug === slug) ?? null;
}

export function productsOf(store: Store): Product[] {
  return store.productIds.map((id) => DEMO_PRODUCTS.find((p) => p.id === id)).filter((p): p is Product => Boolean(p));
}

/** Vendas da semana por canal (painel). Canal ausente = zero vendas. */
export const WEEK_SALES: { day: string; values: Partial<Record<Channel, number>> }[] = [
  { day: 'Seg', values: { SHOPEE: 6, MERCADO_LIVRE: 3, AMAZON: 1, PRESENCIAL: 2 } },
  { day: 'Ter', values: { SHOPEE: 5, MERCADO_LIVRE: 4, AMAZON: 1, HOTMART: 1, PRESENCIAL: 1 } },
  { day: 'Qua', values: { SHOPEE: 8, MERCADO_LIVRE: 2, AMAZON: 2, TIKTOK_SHOP: 1, PRESENCIAL: 3 } },
  { day: 'Qui', values: { SHOPEE: 7, MERCADO_LIVRE: 5, AMAZON: 1, HOTMART: 1, PRESENCIAL: 2 } },
  { day: 'Sex', values: { SHOPEE: 11, MERCADO_LIVRE: 6, AMAZON: 2, HOTMART: 1, TIKTOK_SHOP: 2, PRESENCIAL: 4 } },
  { day: 'Sáb', values: { SHOPEE: 14, MERCADO_LIVRE: 7, AMAZON: 3, HOTMART: 1, TIKTOK_SHOP: 1, PRESENCIAL: 6 } },
  { day: 'Dom', values: { SHOPEE: 9, MERCADO_LIVRE: 4, AMAZON: 1, TIKTOK_SHOP: 1, PRESENCIAL: 1 } },
];

export const salesOf = (values: Partial<Record<Channel, number>>, channel: Channel) => values[channel] ?? 0;

export type Tip = { title: string; body: string; action: string; href: string; tone: 'up' | 'warn' | 'idea' };

export const DEMO_TIPS: Tip[] = [
  {
    title: 'Luminária de piso tem muito clique e pouca venda',
    body: '951 cliques e 6 vendas na semana. O preço está R$ 40 acima de anúncios parecidos. Troque pela mais barata ou destaque o frete grátis.',
    action: 'Ver parecidos',
    href: '/painel/produtos',
    tone: 'warn',
  },
  {
    title: 'Sábado vende quase o dobro',
    body: 'Suas vendas de sábado são 1,8x a média dos outros dias. Poste os achados da semana na sexta à noite e no sábado de manhã.',
    action: 'Agendar postagem',
    href: '/painel/dicas',
    tone: 'up',
  },
  {
    title: 'Beleza está em alta na Shopee',
    body: 'A categoria Beleza cresceu esta semana e o kit de pincéis já é seu campeão de conversão. Adicione mais 2 ou 3 itens da categoria na vitrine.',
    action: 'Ver em alta',
    href: '/painel/produtos',
    tone: 'idea',
  },
];

export const brl = (v: number) => v.toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' });
