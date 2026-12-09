/** Regras da atendente que valem no navegador e no servidor (sem segredo aqui). */

export const TONES = [
  { id: 'AMIGAVEL', label: 'Amigável', sample: 'Oi! Tudo bem? Me conta o que você está procurando que eu te ajudo.' },
  { id: 'PROFISSIONAL', label: 'Profissional', sample: 'Olá, boa tarde! Em que posso ajudar?' },
  { id: 'DESCONTRAIDO', label: 'Descontraída', sample: 'E aí, tudo certo? Bora achar o produto ideal pra você?' },
] as const;
export type Tone = (typeof TONES)[number]['id'];

export const PAYMENTS = ['PIX', 'Dinheiro', 'Cartão de débito', 'Cartão de crédito'] as const;

export const NAME_MAX = 40;
export const GREETING_MAX = 200;
export const EXTRA_MAX = 800;

export type AttendantSettings = {
  enabled: boolean;
  assistant_name: string;
  tone: Tone;
  use_emojis: boolean;
  greeting: string;
  extra_info: string;
  payment_methods: string[];
};

export const DEFAULT_SETTINGS: AttendantSettings = {
  enabled: false,
  assistant_name: '',
  tone: 'AMIGAVEL',
  use_emojis: true,
  greeting: '',
  extra_info: '',
  payment_methods: [],
};

export type AttendantState = {
  /** Plano libera a atendente (Pro). */
  allowed: boolean;
  /** Ponte com o PainelDomu e app da Meta configurados. */
  configured: boolean;
  connected: boolean;
  phone: string | null;
  replies7d: number;
  settings: AttendantSettings;
  /** Mensagem quando não deu para ler a situação agora. */
  error?: string;
};

export function readSettings(v: Partial<Record<keyof AttendantSettings, unknown>> | null | undefined): AttendantSettings {
  const s = v ?? {};
  const tone = TONES.some((t) => t.id === s.tone) ? (s.tone as Tone) : 'AMIGAVEL';
  return {
    enabled: Boolean(s.enabled),
    assistant_name: String(s.assistant_name ?? '')
      .trim()
      .slice(0, NAME_MAX),
    tone,
    use_emojis: s.use_emojis !== false,
    greeting: String(s.greeting ?? '')
      .trim()
      .slice(0, GREETING_MAX),
    extra_info: String(s.extra_info ?? '')
      .trim()
      .slice(0, EXTRA_MAX),
    payment_methods: Array.isArray(s.payment_methods) ? PAYMENTS.filter((p) => (s.payment_methods as unknown[]).includes(p)) : [],
  };
}

export function checkSettings(s: AttendantSettings): string | null {
  if (s.assistant_name && !/^[\p{L}\p{M}' .-]+$/u.test(s.assistant_name)) return 'Use só letras no nome da atendente.';
  return null;
}
