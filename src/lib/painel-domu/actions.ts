'use server';

import { revalidatePath } from 'next/cache';
import { currentAccount } from '@/lib/auth/session';
import { panelFetch } from './client';
import { checkSettings, readSettings, type AttendantSettings } from './attendant';

type Result = { ok: true; message: string; phone?: string } | { ok: false; message: string };

async function proAccount() {
  const account = await currentAccount();
  if (!account) return { error: 'Sua sessão terminou. Entre de novo.' } as const;
  if (account.plan !== 'PRO') return { error: 'A atendente de IA é do plano Pro.' } as const;
  return { account } as const;
}

/**
 * Termina a conexão do WhatsApp: a janela da Meta devolveu o código (vale ~30 s) e o
 * PainelDomu troca pelo token, confere o número e grava. O token nunca passa por aqui.
 */
export async function connectWhatsappAction(input: { code: string; wabaId?: string; phoneNumberId?: string }): Promise<Result> {
  const code = String(input?.code ?? '').trim();
  if (!code || code.length > 2000) return { ok: false, message: 'A Meta não devolveu a autorização. Tente de novo.' };
  const ctx = await proAccount();
  if ('error' in ctx) return { ok: false, message: ctx.error! };
  const { account } = ctx;
  const res = await panelFetch<{ phone: string }>('/api/internal/sales/whatsapp/connect', {
    method: 'POST',
    timeoutMs: 45_000,
    body: {
      account: { id: account.id, name: account.name, email: account.email },
      code,
      wabaId: input.wabaId ? String(input.wabaId).slice(0, 40) : undefined,
      phoneNumberId: input.phoneNumberId ? String(input.phoneNumberId).slice(0, 40) : undefined,
    },
  });
  if (!res.ok) return { ok: false, message: res.error };
  revalidatePath('/painel/atendente');
  return { ok: true, message: 'WhatsApp conectado.', phone: res.phone };
}

/** Liga, desliga e ajusta a atendente. */
export async function saveAttendantAction(input: AttendantSettings): Promise<Result> {
  const settings = readSettings(input);
  const bad = checkSettings(settings);
  if (bad) return { ok: false, message: bad };
  const ctx = await proAccount();
  if ('error' in ctx) return { ok: false, message: ctx.error! };
  const { account } = ctx;
  const res = await panelFetch('/api/internal/sales/assistant', {
    method: 'PUT',
    body: { account: { id: account.id, name: account.name, email: account.email }, settings },
  });
  if (!res.ok) return { ok: false, message: res.error };
  revalidatePath('/painel/atendente');
  return { ok: true, message: settings.enabled ? 'Atendente ligada: ela já responde no seu WhatsApp.' : 'Atendente salva e desligada.' };
}
