/** Regras da cobrança que valem no navegador e no servidor. */

export const onlyDigits = (v: string) => v.replace(/\D/g, '');

function validCpf(d: string): boolean {
  if (d.length !== 11 || /^(\d)\1{10}$/.test(d)) return false;
  const calc = (len: number) => {
    let sum = 0;
    for (let i = 0; i < len; i++) sum += Number(d[i]) * (len + 1 - i);
    const r = (sum * 10) % 11;
    return r === 10 ? 0 : r;
  };
  return calc(9) === Number(d[9]) && calc(10) === Number(d[10]);
}

function validCnpj(d: string): boolean {
  if (d.length !== 14 || /^(\d)\1{13}$/.test(d)) return false;
  const calc = (len: number) => {
    const weights = len === 12 ? [5, 4, 3, 2, 9, 8, 7, 6, 5, 4, 3, 2] : [6, 5, 4, 3, 2, 9, 8, 7, 6, 5, 4, 3, 2];
    const sum = weights.reduce((s, w, i) => s + Number(d[i]) * w, 0);
    const r = sum % 11;
    return r < 2 ? 0 : 11 - r;
  };
  return calc(12) === Number(d[12]) && calc(13) === Number(d[13]);
}

/** CPF (11 dígitos) ou CNPJ (14), com os dígitos verificadores. */
export function validCpfCnpj(v: string): boolean {
  const d = onlyDigits(v);
  return d.length === 11 ? validCpf(d) : d.length === 14 ? validCnpj(d) : false;
}

/** 12345678909 → 123.456.789-09; 14 dígitos → 12.345.678/0001-90. */
export function formatCpfCnpj(v: string): string {
  const d = onlyDigits(v).slice(0, 14);
  if (d.length <= 11)
    return d
      .replace(/(\d{3})(\d)/, '$1.$2')
      .replace(/(\d{3})(\d)/, '$1.$2')
      .replace(/(\d{3})(\d{1,2})$/, '$1-$2');
  return d
    .replace(/^(\d{2})(\d)/, '$1.$2')
    .replace(/^(\d{2})\.(\d{3})(\d)/, '$1.$2.$3')
    .replace(/\.(\d{3})(\d)/, '.$1/$2')
    .replace(/(\d{4})(\d)/, '$1-$2');
}

/** Garantia: nos primeiros dias depois do 1º pagamento, cancelar devolve o valor (uma vez por conta). */
export const GUARANTEE_DAYS = 7;

export const CYCLE_LABEL: Record<string, string> = { MONTHLY: 'Mensal', YEARLY: 'Anual' };

export const METHOD_LABEL: Record<string, string> = { PIX: 'Pix', CREDIT_CARD: 'Cartão de crédito' };

export const STATUS_LABEL: Record<string, string> = {
  PENDING: 'Esperando o pagamento',
  ACTIVE: 'Em dia',
  OVERDUE: 'Pagamento atrasado',
  CANCELED: 'Cancelada',
  FREE: 'Grátis pelo cupom',
};

/* ---------- Cupons ---------- */

/** O Asaas não emite cobrança abaixo deste valor. */
export const MIN_CHARGE = 5;

/** PERCENT e FIXED dão desconto; FREE libera o painel sem cobrar (meses grátis). */
export type CouponKind = 'PERCENT' | 'FIXED' | 'FREE';
export type CouponTerms = { code: string; kind: CouponKind; amount: number; months: number | null; plan: string | null };

export const COUPON_CODE_RE = /^[A-Z0-9][A-Z0-9_-]{2,29}$/;

export const normalizeCode = (v: string) =>
  v
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toUpperCase()
    .replace(/\s+/g, '')
    .slice(0, 30);

/** Valor da mensalidade com o desconto (arredondado em centavos, nunca negativo). */
export function discounted(price: number, c: Pick<CouponTerms, 'kind' | 'amount'>): number {
  if (c.kind === 'FREE') return 0;
  const off = c.kind === 'PERCENT' ? (price * Math.min(100, c.amount)) / 100 : c.amount;
  return Math.max(0, Math.round((price - off) * 100) / 100);
}

const money = (n: number) => n.toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' });

/** "20% de desconto nos 3 primeiros meses", "R$ 10,00 de desconto todo mês", "3 meses grátis". */
export function couponLabel(c: Pick<CouponTerms, 'kind' | 'amount' | 'months'>): string {
  if (c.kind === 'FREE') return c.months === null ? 'Grátis para sempre' : c.months === 1 ? '1 mês grátis' : `${c.months} meses grátis`;
  const what = c.kind === 'PERCENT' ? `${String(c.amount).replace('.', ',')}% de desconto` : `${money(c.amount)} de desconto`;
  if (c.months === null) return `${what} todo mês`;
  return c.months === 1 ? `${what} no primeiro mês` : `${what} nos ${c.months} primeiros meses`;
}
