import type { Channel } from '@/lib/channels';

/**
 * Lojas de vendedor que a pessoa conecta com o login oficial da plataforma (os anúncios DELA, venda própria,
 * sem comissão). Não confundir com a conta de afiliado (Programas). Serve para a tela (sem segredo).
 */
export type SellerProvider = 'MERCADO_LIVRE' | 'SHOPEE';

export type SellerProviderDef = {
  id: SellerProvider;
  /** Canal dos produtos e vendas que vêm dessa loja. */
  channel: Channel;
  /** Canal com o logo da plataforma (ícone do cartão). */
  icon: Channel;
  name: string;
  /** Nome curto do filtro em Produtos ("Minha loja no ML"). */
  short: string;
  /** ?origem= em Produtos e ?<origin>= com o aviso da volta do login. */
  origin: 'ml' | 'shopee';
  connectPath: string;
  /** Preposições para os textos: "do Mercado Livre" / "da Shopee", "com o" / "com a", "no" / "na". */
  de: string;
  com: string;
  no: string;
};

export const SELLER_PROVIDERS: Record<SellerProvider, SellerProviderDef> = {
  MERCADO_LIVRE: {
    id: 'MERCADO_LIVRE',
    channel: 'ML_LOJA',
    icon: 'MERCADO_LIVRE',
    name: 'Mercado Livre',
    short: 'ML',
    origin: 'ml',
    connectPath: '/api/mercadolivre/conectar',
    de: 'do Mercado Livre',
    com: 'com o Mercado Livre',
    no: 'no Mercado Livre',
  },
  SHOPEE: {
    id: 'SHOPEE',
    channel: 'SHOPEE_LOJA',
    icon: 'SHOPEE',
    name: 'Shopee',
    short: 'Shopee',
    origin: 'shopee',
    connectPath: '/api/shopee/conectar',
    de: 'da Shopee',
    com: 'com a Shopee',
    no: 'na Shopee',
  },
};

export const SELLER_PROVIDER_IDS = Object.keys(SELLER_PROVIDERS) as SellerProvider[];

export const isSellerProvider = (v: unknown): v is SellerProvider => typeof v === 'string' && v in SELLER_PROVIDERS;

/** Canais de anúncio da própria loja do vendedor: o valor da venda é ganho dele, sem comissão. */
export const SELLER_CHANNELS: Channel[] = SELLER_PROVIDER_IDS.map((p) => SELLER_PROVIDERS[p].channel);
