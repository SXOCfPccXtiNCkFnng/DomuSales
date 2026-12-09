import 'server-only';
import type { Account } from '@/lib/auth/session';
import { metaConfig, panelEnabled, panelFetch } from './client';
import { DEFAULT_SETTINGS, readSettings, type AttendantState } from './attendant';

/** Situação do WhatsApp e da atendente da conta (vem do PainelDomu). */
export async function getAttendantState(account: Account | null): Promise<AttendantState> {
  const base: AttendantState = {
    allowed: account?.plan === 'PRO',
    configured: panelEnabled() && Boolean(metaConfig()),
    connected: false,
    phone: null,
    replies7d: 0,
    settings: DEFAULT_SETTINGS,
  };
  if (!account || !base.configured) return base;
  const res = await panelFetch<{ connected: boolean; phone: string | null; replies7d: number; assistant: Record<string, unknown> }>(
    `/api/internal/sales/whatsapp/status?account=${encodeURIComponent(account.id)}`,
    { timeoutMs: 8000 },
  );
  if (!res.ok) return { ...base, error: res.error };
  return { ...base, connected: res.connected, phone: res.phone, replies7d: res.replies7d ?? 0, settings: readSettings(res.assistant) };
}
