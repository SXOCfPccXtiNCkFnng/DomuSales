import 'server-only';
import { timingSafeEqual } from 'node:crypto';

/**
 * Ponte com o PainelDomu (painel.domutech.digital), que cuida do WhatsApp: conexão oficial da
 * Meta, webhook, atendente de IA e envios. O Domu Sales não tem motor de WhatsApp próprio.
 * A mesma chave serve nos dois sentidos: aqui DOMU_PANEL_API_KEY, lá DOMU_SALES_API_KEY.
 */

const url = () => (process.env.DOMU_PANEL_URL || '').replace(/\/+$/, '');
const key = () => process.env.DOMU_PANEL_API_KEY || '';

export const panelEnabled = () => Boolean(url() && key().length >= 32);

/** Conexão pela janela da Meta: precisa do app e da configuração do Embedded Signup. */
export const metaConfig = () => {
  const appId = process.env.NEXT_PUBLIC_META_APP_ID || '';
  const configId = process.env.NEXT_PUBLIC_META_CONFIG_ID || '';
  return appId && configId ? { appId, configId } : null;
};

export type PanelResult<T> = ({ ok: true } & T) | { ok: false; error: string; status: number };

export async function panelFetch<T>(path: string, init?: { method?: string; body?: unknown; timeoutMs?: number }): Promise<PanelResult<T>> {
  if (!panelEnabled()) return { ok: false, error: 'A conexão com o WhatsApp ainda não foi configurada.', status: 503 };
  try {
    const res = await fetch(`${url()}${path}`, {
      method: init?.method ?? 'GET',
      headers: { Authorization: `Bearer ${key()}`, ...(init?.body ? { 'Content-Type': 'application/json' } : {}) },
      body: init?.body ? JSON.stringify(init.body) : undefined,
      cache: 'no-store',
      signal: AbortSignal.timeout(init?.timeoutMs ?? 20_000),
    });
    const data = (await res.json().catch(() => ({}))) as Record<string, unknown>;
    if (!res.ok || data.ok === false) return { ok: false, error: String(data.error || 'O serviço do WhatsApp não respondeu. Tente de novo.'), status: res.status };
    return { ok: true, ...(data as T) };
  } catch {
    return { ok: false, error: 'O serviço do WhatsApp não respondeu. Tente de novo em instantes.', status: 504 };
  }
}

/** Confere a chave que o PainelDomu manda quando chama o Domu Sales (catálogo). */
export function isPanelRequest(authorization: string | null): boolean {
  const k = key();
  if (k.length < 32) return false;
  const want = Buffer.from(`Bearer ${k}`);
  const got = Buffer.from(authorization ?? '');
  return got.length === want.length && timingSafeEqual(got, want);
}
