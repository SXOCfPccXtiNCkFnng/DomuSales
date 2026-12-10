'use server';

import { revalidatePath } from 'next/cache';
import { currentAccount } from '@/lib/auth/session';
import { supabaseAdmin } from '@/lib/supabase';
import { panelFetch } from './client';
import { checkSettings, readSettings, type AttendantSettings } from './attendant';
import { whatsappAllowed } from './access';
import { planById } from '@/lib/plans';

type Result = { ok: true; message: string; phone?: string } | { ok: false; message: string };

/** Conta como o PainelDomu vê: o nome é o da loja (vai no {{empresa}} e na fala da atendente). */
async function panelAccount(account: { id: string; name: string; email: string }) {
  const db = supabaseAdmin();
  const { data } = db
    ? await db.from('stores').select('name').eq('account_id', account.id).eq('published', true).order('created_at').limit(1).maybeSingle<{ name: string }>()
    : { data: null };
  return { id: account.id, name: data?.name || account.name, email: account.email };
}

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
      account: await panelAccount(account),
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
    body: { account: await panelAccount(account), settings },
  });
  if (!res.ok) return { ok: false, message: res.error };
  revalidatePath('/painel/atendente');
  return { ok: true, message: settings.enabled ? 'Atendente ligada: ela já responde no seu WhatsApp.' : 'Atendente salva e desligada.' };
}

/**
 * Dispara (ou agenda) uma mensagem aprovada para todos os contatos que conversaram com a loja.
 * O PainelDomu confere de novo o plano, o modelo aprovado, o opt-out e a cota da Meta.
 */
export async function sendCampaignAction(input: { templateName: string; values: Record<string, string>; headerImageUrl?: string; scheduledAt?: string }): Promise<Result> {
  const ctx = await proAccount();
  if ('error' in ctx) return { ok: false, message: ctx.error! };
  const { account } = ctx;
  const allowed = await whatsappAllowed(account.id);
  if (!allowed.allowed) return { ok: false, message: 'Os disparos são do plano Pro com o pagamento em dia.' };
  const values: Record<string, string> = {};
  for (const [k, v] of Object.entries(input?.values ?? {}).slice(0, 10)) {
    const text = String(v ?? '')
      .replace(/\s+/g, ' ')
      .trim();
    if (!text) return { ok: false, message: 'Preencha todos os campos da mensagem.' };
    if (text.length > 300) return { ok: false, message: 'Cada campo pode ter até 300 caracteres.' };
    if (k === 'link' && !/^https:\/\/\S+$/.test(text)) return { ok: false, message: 'O link precisa começar com https://.' };
    values[k.slice(0, 40)] = text;
  }
  const scheduledAt = input?.scheduledAt ? new Date(input.scheduledAt) : null;
  if (scheduledAt && (Number.isNaN(scheduledAt.getTime()) || scheduledAt.getTime() < Date.now())) return { ok: false, message: 'Escolha um horário no futuro.' };
  const res = await panelFetch<{ campaign: { status: string; totalLeads: number; sentCount: number } }>('/api/internal/sales/campaigns', {
    method: 'POST',
    timeoutMs: 65_000,
    body: {
      account: await panelAccount(account),
      templateName: String(input?.templateName ?? '').slice(0, 60),
      values,
      headerImageUrl: input?.headerImageUrl || undefined,
      scheduledAt: scheduledAt?.toISOString(),
      monthlyLimit: planById(account.plan).whatsappMessages,
    },
  });
  if (!res.ok) return { ok: false, message: res.error };
  revalidatePath('/painel/disparos');
  const c = res.campaign;
  return {
    ok: true,
    message: c.status === 'SCHEDULED' ? `Agendado para ${c.totalLeads} contatos.` : `Enviando para ${c.totalLeads} contatos. Os primeiros já saíram; o resto vai em seguida.`,
  };
}
