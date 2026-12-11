import type { Plan } from '@/lib/auth/rules';

/**
 * Planos (fonte única: página inicial, escolha do plano, pagamento e configurações).
 *
 * Conta dos custos (dez/2026), para nenhum plano dar prejuízo:
 * - Vídeo com IA é o que mais custa para a Domu (uns R$ 4 a R$ 8 por vídeo no Gemini), por isso
 *   conta em créditos: vídeo de até 10 s gasta 1, o de 15 s gasta 2 (`videoCredits`).
 * - Disparos no WhatsApp: a Meta cobra cada mensagem de oferta no cartão da conta do WhatsApp
 *   Business do próprio cliente; o limite é só para não virar spam.
 * - Atendente de IA e textos da IA: poucos centavos por conversa.
 * - Anual: paga 10 meses e usa 12 (`yearly`).
 */
export type PlanDef = {
  id: Plan;
  name: string;
  /** Mensalidade. */
  price: number;
  /** Valor do plano anual (cobrado de uma vez). */
  yearly: number;
  blurb: string;
  cta: string;
  highlight?: boolean;
  /** Quantas lojas o plano libera (Infinity: sem limite; use `storesLimit` para mostrar). */
  stores: number;
  /** Quantos produtos a conta pode ter somando todas as lojas (null: sem limite). */
  products: number | null;
  /** Créditos de vídeo com IA por mês (0: sem vídeos). Vídeo de 15 s gasta 2. */
  aiVideos: number;
  /** Atendente de IA e disparos no WhatsApp. */
  whatsapp: boolean;
  /** Mensagens de disparo no WhatsApp por mês (0: sem disparos). */
  whatsappMessages: number;
  features: string[];
};

export const PLANS: PlanDef[] = [
  {
    id: 'INICIAL',
    name: 'Inicial',
    price: 39.9,
    yearly: 399,
    blurb: 'Para testar a ideia e fazer as primeiras vendas.',
    cta: 'Começar no Inicial',
    stores: 2,
    products: 30,
    aiVideos: 0,
    whatsapp: false,
    whatsappMessages: 0,
    features: [
      'Até 2 lojas, cada uma com endereço próprio',
      'Até 30 produtos',
      'Shopee, Mercado Livre, Amazon e mais 17 programas',
      'Produtos seus com pedido pelo WhatsApp',
      'Cliques e vendas num painel só',
      'Produtos em alta, post para o grupo e Dicas da IA',
    ],
  },
  {
    id: 'ESSENCIAL',
    name: 'Essencial',
    price: 69.9,
    yearly: 699,
    blurb: 'Para quem já divulga todo dia.',
    cta: 'Começar no Essencial',
    highlight: true,
    stores: 5,
    products: 150,
    aiVideos: 5,
    whatsapp: false,
    whatsappMessages: 0,
    features: ['Tudo do Inicial', 'Até 5 lojas', 'Até 150 produtos', '5 vídeos com IA por mês para TikTok e Reels'],
  },
  {
    id: 'PRO',
    name: 'Pro',
    price: 129.9,
    yearly: 1299,
    blurb: 'Para vender todo dia, com o WhatsApp no automático.',
    cta: 'Começar no Pro',
    stores: Infinity,
    products: null,
    aiVideos: 12,
    whatsapp: true,
    whatsappMessages: 1000,
    features: ['Tudo do Essencial', 'Lojas e produtos sem limite', 'Atendente de IA no seu WhatsApp oficial', 'Disparos de ofertas para quem pediu', '12 vídeos com IA por mês'],
  },
];

export const PLAN_IDS = PLANS.map((p) => p.id);

export const planById = (id: Plan | string) => PLANS.find((p) => p.id === id) ?? PLANS[1];

/** O próximo plano acima (para os avisos de "passe para..."), ou null no Pro. */
export const nextPlan = (id: Plan) => PLANS[PLANS.findIndex((p) => p.id === id) + 1] ?? null;

/** Plano mais barato que libera vídeos e o que libera o WhatsApp (para os avisos). */
export const firstPlanWith = (test: (p: PlanDef) => boolean) => PLANS.find(test) ?? PLANS[PLANS.length - 1];

/** Quanto sai por mês no anual (para mostrar "R$ 33,25/mês no anual"). */
export const yearlyPerMonth = (p: PlanDef) => Math.floor((p.yearly / 12) * 100) / 100;

/** Créditos de vídeo: até 10 s gasta 1, 15 s gasta 2 (o custo da IA vai pelos segundos). */
export const videoCredits = (seconds: number) => (seconds > 10 ? 2 : 1);

/** "1 loja" / "3 lojas" / "lojas sem limite" */
export const storesLabel = (n: number) => (!Number.isFinite(n) ? 'lojas sem limite' : n === 1 ? '1 loja' : `${n} lojas`);

/** Limite de lojas para as telas (null: sem limite). */
export const storesLimit = (p: PlanDef) => (Number.isFinite(p.stores) ? p.stores : null);

export type BillingCycle = 'MONTHLY' | 'YEARLY';
export const parseCycle = (v: unknown): BillingCycle => (v === 'YEARLY' ? 'YEARLY' : 'MONTHLY');
export const priceFor = (p: PlanDef, cycle: BillingCycle) => (cycle === 'YEARLY' ? p.yearly : p.price);
