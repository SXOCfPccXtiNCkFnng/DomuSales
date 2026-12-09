/** Regras das configurações da conta (tela e servidor usam as mesmas). */

export type Preferences = {
  /** Resumo da semana por e-mail (cliques, vendas, o que mais vendeu). */
  weeklySummary: boolean;
  /** Aviso no WhatsApp a cada venda registrada. */
  saleAlert: boolean;
  /** Dicas da IA toda segunda-feira. */
  aiTips: boolean;
  /** Novidades da Domu Sales (poucas vezes por mês). */
  news: boolean;
};

export const DEFAULT_PREFERENCES: Preferences = { weeklySummary: true, saleAlert: true, aiTips: true, news: false };

export const PREFERENCE_ITEMS: { key: keyof Preferences; title: string; text: string; channel: 'E-mail' | 'WhatsApp'; pro?: boolean }[] = [
  { key: 'weeklySummary', title: 'Resumo da semana', text: 'Cliques, vendas e o produto que mais vendeu, toda segunda.', channel: 'E-mail' },
  { key: 'saleAlert', title: 'Aviso de venda', text: 'Uma mensagem a cada venda registrada nas suas lojas.', channel: 'WhatsApp' },
  { key: 'aiTips', title: 'Dicas da IA', text: 'O que vale a pena divulgar na semana, com base nos seus números.', channel: 'E-mail', pro: true },
  { key: 'news', title: 'Novidades da Domu Sales', text: 'Recursos novos e programas de afiliados que entraram. Poucas vezes por mês.', channel: 'E-mail' },
];

/** Junta o que veio do banco com o padrão (campos novos entram ligados ou desligados conforme o padrão). */
export function readPreferences(raw: unknown): Preferences {
  const r = (raw && typeof raw === 'object' ? raw : {}) as Record<string, unknown>;
  const out = { ...DEFAULT_PREFERENCES };
  for (const k of Object.keys(DEFAULT_PREFERENCES) as (keyof Preferences)[]) if (typeof r[k] === 'boolean') out[k] = r[k] as boolean;
  return out;
}

/** Palavra que a pessoa digita para confirmar a exclusão da conta. */
export const DELETE_WORD = 'EXCLUIR';

/** "Chrome no Windows" a partir do user-agent (só para a lista de aparelhos). */
export function describeDevice(ua: string | null): string {
  if (!ua) return 'Aparelho desconhecido';
  const browser = /Edg\//.test(ua)
    ? 'Edge'
    : /OPR\//.test(ua)
      ? 'Opera'
      : /Chrome\//.test(ua)
        ? 'Chrome'
        : /Firefox\//.test(ua)
          ? 'Firefox'
          : /Safari\//.test(ua)
            ? 'Safari'
            : 'Navegador';
  const os = /iPhone|iPad/.test(ua) ? 'iPhone' : /Android/.test(ua) ? 'Android' : /Windows/.test(ua) ? 'Windows' : /Mac OS X/.test(ua) ? 'Mac' : /Linux/.test(ua) ? 'Linux' : '';
  return os ? `${browser} no ${os}` : browser;
}
