import 'server-only';

/**
 * Cliente HTTP do Asaas (mesmo padrão do PainelDomu). ASAAS_ENV=production usa a conta real;
 * qualquer outro valor usa o sandbox. Sem ASAAS_API_KEY, a cobrança fica desligada
 * (a pessoa escolhe o plano sem pagar, como antes).
 */

export type BillingType = 'PIX' | 'CREDIT_CARD';

const baseUrl = () => (['production', 'prod'].includes((process.env.ASAAS_ENV || 'sandbox').toLowerCase()) ? 'https://api.asaas.com/v3' : 'https://api-sandbox.asaas.com/v3');

export function asaasKey(): string | null {
  const key = (process.env.ASAAS_API_KEY || '').replace(/['"]/g, '').trim();
  return key.length > 10 ? key : null;
}

export const billingEnabled = () => asaasKey() !== null;

export function asaasWebhookToken(): string | null {
  const t = process.env.ASAAS_WEBHOOK_TOKEN?.trim();
  return t && t.length >= 8 ? t : null;
}

export class AsaasError extends Error {
  constructor(
    message: string,
    public status: number,
  ) {
    super(message);
  }
}

async function call<T>(path: string, init: RequestInit = {}): Promise<T> {
  const key = asaasKey();
  if (!key) throw new AsaasError('Cobrança não configurada (ASAAS_API_KEY).', 500);
  const res = await fetch(`${baseUrl()}${path}`, {
    ...init,
    headers: { 'Content-Type': 'application/json', access_token: key, 'User-Agent': 'DomuSales', ...(init.headers as Record<string, string>) },
    cache: 'no-store',
    signal: AbortSignal.timeout(15_000),
  });
  const text = await res.text();
  let body: unknown = null;
  try {
    body = text ? JSON.parse(text) : null;
  } catch {
    body = text;
  }
  if (!res.ok) {
    const desc = (body as { errors?: { description?: string }[] } | null)?.errors?.[0]?.description;
    throw new AsaasError(desc || `Asaas respondeu ${res.status}`, res.status);
  }
  return body as T;
}

export type AsaasCustomer = { id: string; cpfCnpj?: string };

export async function findOrCreateCustomer(input: { accountId: string; name: string; email: string; cpfCnpj: string; phone?: string }): Promise<AsaasCustomer> {
  const found = await call<{ data?: AsaasCustomer[] }>(`/customers?externalReference=${encodeURIComponent(`ds:${input.accountId}`)}&limit=1`);
  const existing = found.data?.[0];
  if (existing) {
    if (existing.cpfCnpj !== input.cpfCnpj) await call(`/customers/${existing.id}`, { method: 'PUT', body: JSON.stringify({ cpfCnpj: input.cpfCnpj, name: input.name }) });
    return existing;
  }
  return call<AsaasCustomer>('/customers', {
    method: 'POST',
    body: JSON.stringify({
      name: input.name,
      email: input.email,
      cpfCnpj: input.cpfCnpj,
      mobilePhone: input.phone || undefined,
      externalReference: `ds:${input.accountId}`,
    }),
  });
}

export type AsaasSubscription = { id: string; status: string; value: number; nextDueDate?: string };

export type Cycle = 'MONTHLY' | 'YEARLY';

/** `firstDueDate`: vencimento da 1ª cobrança (padrão: hoje; no fim dos meses grátis, a data em que acabam). `cycle`: mensal ou anual. */
export function createSubscription(input: {
  customer: string;
  billingType: BillingType;
  value: number;
  description: string;
  accountId: string;
  firstDueDate?: string;
  cycle?: Cycle;
}) {
  return call<AsaasSubscription>('/subscriptions', {
    method: 'POST',
    body: JSON.stringify({
      customer: input.customer,
      billingType: input.billingType,
      value: Number(input.value.toFixed(2)),
      nextDueDate: input.firstDueDate ?? new Date().toISOString().slice(0, 10),
      cycle: input.cycle ?? 'MONTHLY',
      description: input.description,
      externalReference: `ds:${input.accountId}`,
    }),
  });
}

export function updateSubscription(id: string, input: { value?: number; description?: string; billingType?: BillingType; cycle?: Cycle }) {
  return call<AsaasSubscription>(`/subscriptions/${id}`, {
    method: 'PUT',
    body: JSON.stringify({ ...input, ...(input.value !== undefined ? { value: Number(input.value.toFixed(2)) } : {}), updatePendingPayments: true }),
  });
}

export async function cancelSubscription(id: string): Promise<void> {
  await call(`/subscriptions/${id}`, { method: 'DELETE' });
}

export type AsaasPayment = {
  id: string;
  status: string;
  value: number;
  dueDate: string;
  invoiceUrl?: string;
  billingType?: string;
  subscription?: string;
  /** Dia em que o dinheiro caiu (Pix) ou a compra foi aprovada (cartão). */
  paymentDate?: string | null;
  confirmedDate?: string | null;
  clientPaymentDate?: string | null;
};

export async function subscriptionPayments(id: string): Promise<AsaasPayment[]> {
  const r = await call<{ data?: AsaasPayment[] }>(`/subscriptions/${id}/payments?limit=10`);
  return r.data ?? [];
}

export const getPayment = (id: string) => call<AsaasPayment>(`/payments/${id}`);

export type PixQr = { encodedImage?: string; payload?: string; expirationDate?: string };
export const pixQrCode = (paymentId: string) => call<PixQr>(`/payments/${paymentId}/pixQrCode`);

/** Devolve o valor de uma cobrança paga (garantia de 7 dias). Pix volta para a conta; cartão, na fatura. */
export async function refundPayment(id: string): Promise<void> {
  await call(`/payments/${id}/refund`, { method: 'POST', body: JSON.stringify({}) });
}

/** Pagamento que conta como pago. */
export const isPaidStatus = (s: string) => ['CONFIRMED', 'RECEIVED', 'RECEIVED_IN_CASH'].includes(s);
