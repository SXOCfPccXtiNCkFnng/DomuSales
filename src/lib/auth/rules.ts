/**
 * Regras de cadastro e login. Usadas no formulário (aviso na hora) e no servidor
 * (a validação que vale de verdade).
 */

export const PASSWORD_MIN = 8;
export const PASSWORD_MAX = 72;
export const MAX_FAILED_LOGINS = 5;
export const LOCK_MINUTES = 15;
export const SESSION_DAYS = 30;
export const SESSION_COOKIE = 'ds_sessao';
/** Modo demonstração: plano já escolhido nesta sessão do navegador. */
export const DEMO_PLAN_COOKIE = 'ds_plano';

export type Plan = 'INICIAL' | 'ESSENCIAL' | 'PRO';

export type AuthField = 'name' | 'email' | 'password' | 'terms' | 'form';
export type AuthState = {
  errors?: Partial<Record<AuthField, string>>;
  values?: { name?: string; email?: string };
};

export const normalizeEmail = (v: string) => v.trim().toLowerCase();

export function checkName(name: string): string | null {
  const n = name.trim();
  if (!n) return 'Informe seu nome.';
  if (n.length < 2) return 'Use pelo menos 2 letras.';
  if (n.length > 120) return 'Use no máximo 120 caracteres.';
  return null;
}

export function checkEmail(email: string): string | null {
  const e = normalizeEmail(email);
  if (!e) return 'Informe seu e-mail.';
  if (e.length > 255 || !/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(e)) return 'Esse e-mail não parece válido.';
  return null;
}

/** Itens da senha, para a lista que acende enquanto a pessoa digita. */
export function passwordChecks(password: string) {
  return [
    { label: `Pelo menos ${PASSWORD_MIN} caracteres`, ok: password.length >= PASSWORD_MIN },
    { label: 'Uma letra e um número', ok: /[A-Za-zÀ-ÿ]/.test(password) && /\d/.test(password) },
  ];
}

export function checkNewPassword(password: string, email: string): string | null {
  if (password.length < PASSWORD_MIN) return `A senha precisa de pelo menos ${PASSWORD_MIN} caracteres.`;
  if (password.length > PASSWORD_MAX) return `Use no máximo ${PASSWORD_MAX} caracteres.`;
  if (!passwordChecks(password).every((c) => c.ok)) return 'Use pelo menos uma letra e um número.';
  if (normalizeEmail(email) && password.toLowerCase() === normalizeEmail(email)) return 'A senha não pode ser igual ao e-mail.';
  return null;
}

export const parsePlan = (v: unknown): Plan => {
  const p = String(v).toUpperCase();
  return p === 'PRO' || p === 'INICIAL' ? p : 'ESSENCIAL';
};

/** Só aceita voltar para uma página do próprio site (evita redirecionar para fora). */
export function safeNext(v: unknown, fallback = '/painel'): string {
  const s = String(v ?? '');
  return s.startsWith('/') && !s.startsWith('//') && !s.startsWith('/\\') ? s : fallback;
}
