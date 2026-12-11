import { supabaseAdmin } from '@/lib/supabase';
import { currentTokenHash, type Account } from '@/lib/auth/session';
import { DEFAULT_PREFERENCES, describeDevice, readPreferences, type Preferences } from './rules';
import { billingEnabled } from '@/lib/billing/asaas';
import { getSubscription } from '@/lib/billing/access';

export type SettingsData = {
  name: string;
  email: string;
  plan: Account['plan'];
  phone: string;
  createdAt: string | null;
  preferences: Preferences;
  sessions: { key: string; device: string; since: string; current: boolean }[];
  counts: { stores: number; products: number };
  /** Assinatura no Asaas (null: cobrança desligada ou conta liberada sem cobrança). */
  billing: { status: string; method: string; paidUntil: string | null; value: number; openInvoice: boolean; coupon: string | null; cycle: 'MONTHLY' | 'YEARLY' } | null;
  demo: boolean;
};

/** Tudo que a tela de configurações mostra. Sem banco, dados de exemplo. */
export async function getSettingsData(account: Account | null): Promise<SettingsData> {
  const db = supabaseAdmin();
  if (!db || !account) {
    return {
      name: 'Demonstração',
      email: 'voce@exemplo.com',
      plan: 'ESSENCIAL',
      phone: '',
      createdAt: null,
      preferences: DEFAULT_PREFERENCES,
      sessions: [{ key: 'demo', device: 'Este navegador', since: new Date().toISOString(), current: true }],
      counts: { stores: 1, products: 11 },
      billing: null,
      demo: true,
    };
  }
  const mine = await currentTokenHash();
  const [{ data: acc }, { data: sessions }, { count: stores }, { count: products }, sub] = await Promise.all([
    db.from('accounts').select('phone, created_at, preferences').eq('id', account.id).maybeSingle<{ phone: string | null; created_at: string | null; preferences: unknown }>(),
    db
      .from('sessions')
      .select('token_hash, user_agent, created_at, expires_at')
      .eq('account_id', account.id)
      .gt('expires_at', new Date().toISOString())
      .order('created_at', { ascending: false })
      .limit(20)
      .returns<{ token_hash: string; user_agent: string | null; created_at: string }[]>(),
    db.from('stores').select('id', { count: 'exact', head: true }).eq('account_id', account.id),
    db.from('products').select('id', { count: 'exact', head: true }).eq('account_id', account.id),
    billingEnabled() ? getSubscription(db, account.id) : Promise.resolve(null),
  ]);
  return {
    name: account.name,
    email: account.email,
    plan: account.plan,
    phone: acc?.phone ? acc.phone.replace(/^55/, '') : '',
    createdAt: acc?.created_at ?? null,
    preferences: readPreferences(acc?.preferences),
    // O hash da sessão nunca vai para a tela: só um índice e se é este aparelho.
    sessions: (sessions ?? []).map((s, i) => ({ key: String(i), device: describeDevice(s.user_agent), since: s.created_at, current: s.token_hash === mine })),
    counts: { stores: stores ?? 0, products: products ?? 0 },
    billing: sub
      ? {
          status: sub.status,
          method: sub.billing_type,
          paidUntil: sub.paid_until,
          value: Number(sub.value),
          openInvoice: Boolean(sub.current_payment_id),
          coupon: sub.coupon_code ?? null,
          cycle: sub.cycle === 'YEARLY' ? 'YEARLY' : 'MONTHLY',
        }
      : null,
    demo: false,
  };
}
