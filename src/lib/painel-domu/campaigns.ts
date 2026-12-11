/** Disparos no WhatsApp: tipos e textos que valem no navegador e no servidor. */

export type CampaignTemplate = {
  id: string | null;
  name: string;
  description: string;
  /** APPROVED, PENDING, REJECTED ou NOT_SENT (ainda não foi para a Meta). */
  status: string;
  body: string;
  image: boolean;
  /** Variáveis que a pessoa preenche ({{nome}} e {{empresa}} entram sozinhas). */
  variables: string[];
};

export type CampaignRow = {
  id: string;
  name: string;
  status: string;
  total_leads: number;
  sent_count: number;
  delivered_count: number;
  read_count: number;
  failed_count: number;
  created_at: string;
  scheduled_at: string | null;
};

export type ProductOption = {
  id: string;
  title: string;
  price: number;
  oldPrice: number | null;
  link: string;
  /** Mesmo link, contado como clique do grupo de achadinhos. */
  groupLink: string;
  image: string | null;
  /** Produto da própria pessoa (sem comissão): o post do grupo não leva o aviso de publicidade. */
  own?: boolean;
};

export type CampaignsState = {
  allowed: boolean;
  configured: boolean;
  connected: boolean;
  templates: CampaignTemplate[];
  contacts: number;
  campaigns: CampaignRow[];
  usedThisMonth: number;
  monthlyLimit: number;
  products: ProductOption[];
  storeUrl: string | null;
  error?: string;
};

export const VARIABLE_LABEL: Record<string, string> = {
  novidade: 'O que chegou',
  oferta: 'A oferta',
  link: 'Link',
};

export const TEMPLATE_STATUS: Record<string, { label: string; tone: 'ok' | 'wait' | 'bad' }> = {
  APPROVED: { label: 'Aprovada', tone: 'ok' },
  PENDING: { label: 'Em análise na Meta', tone: 'wait' },
  NOT_SENT: { label: 'Preparando', tone: 'wait' },
  REJECTED: { label: 'Recusada pela Meta', tone: 'bad' },
};

export const CAMPAIGN_STATUS: Record<string, string> = {
  RUNNING: 'Enviando',
  SCHEDULED: 'Agendado',
  COMPLETED: 'Enviado',
  FAILED: 'Falhou',
  PAUSED: 'Pausado',
  CANCELED: 'Cancelado',
};

/** Texto da mensagem com os valores, para a prévia. */
export function fillPreview(body: string, values: Record<string, string>, storeName: string): string {
  return body.replace(/\{\{\s*([^}]+?)\s*\}\}/g, (_, v: string) => {
    if (v === 'nome') return 'Maria';
    if (v === 'empresa') return storeName;
    return values[v]?.trim() || `[${VARIABLE_LABEL[v] ?? v}]`;
  });
}
