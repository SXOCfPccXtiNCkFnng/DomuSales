import type { Plan } from '@/lib/auth/rules';

/**
 * Planos (fonte única: página inicial e configurações).
 * Valores alinhados ao pacote (vários programas, produto próprio, IA no Pro).
 */
export const PLANS: {
  id: Plan;
  name: string;
  price: number;
  blurb: string;
  cta: string;
  highlight?: boolean;
  /** Quantas lojas o plano libera. */
  stores: number;
  /** Quantos produtos a conta pode ter somando todas as lojas (null: sem limite). */
  products: number | null;
  /** Mensagens de disparo no WhatsApp por mês (0: sem disparos). Provisório. */
  whatsappMessages: number;
  /** Vídeos com IA por mês (0: sem vídeos). Provisório: cada vídeo custa uns US$ 0,70 no Gemini. */
  aiVideos: number;
  features: string[];
}[] = [
  {
    id: 'ESSENCIAL',
    name: 'Essencial',
    price: 69.9,
    blurb: 'Para tirar a primeira loja do papel.',
    cta: 'Começar no Essencial',
    stores: 1,
    products: 100,
    whatsappMessages: 0,
    aiVideos: 0,
    features: [
      '1 loja com endereço próprio',
      'Até 100 produtos, com ou sem estoque',
      'Produtos em alta das grandes lojas',
      'Pedidos dos seus produtos pelo WhatsApp',
      'Cliques por produto e por dia',
    ],
  },
  {
    id: 'PRO',
    name: 'Pro',
    price: 129.9,
    blurb: 'Para quem quer vender todo dia.',
    cta: 'Começar no Pro',
    highlight: true,
    stores: 3,
    products: null,
    whatsappMessages: 1000,
    aiVideos: 10,
    features: [
      'Até 3 lojas',
      'Produtos sem limite',
      'Atendente de IA no seu WhatsApp',
      'Vídeos com IA para TikTok e Reels',
      'Dicas da IA toda semana',
      'Vendas presenciais no mesmo painel',
      'Seu próprio domínio',
    ],
  },
];

export const planById = (id: Plan) => PLANS.find((p) => p.id === id) ?? PLANS[0];

/** "1 loja" / "3 lojas" */
export const storesLabel = (n: number) => (n === 1 ? '1 loja' : `${n} lojas`);
