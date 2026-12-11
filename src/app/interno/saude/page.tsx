import { CheckCircle2, CircleAlert, Info, XCircle } from 'lucide-react';
import { PageHeader, PanelTitle } from '@/components/painel/ui';
import { ActionButton } from '@/components/interno/ActionButton';
import { cleanExpiredSessionsAction } from '@/lib/interno/actions';
import { requireAdmin } from '@/lib/interno/guard';
import { countOf, int } from '@/lib/interno/queries';
import { EMAIL_FROM, emailProvider } from '@/lib/email/send';

type Status = 'ok' | 'warn' | 'fail' | 'info';
type Check = { label: string; status: Status; detail: string };

const ICON = {
  ok: <CheckCircle2 className="h-5 w-5 shrink-0 text-emerald-600" aria-hidden />,
  warn: <CircleAlert className="h-5 w-5 shrink-0 text-amber-500" aria-hidden />,
  fail: <XCircle className="h-5 w-5 shrink-0 text-red-600" aria-hidden />,
  info: <Info className="h-5 w-5 shrink-0 text-slate-400" aria-hidden />,
};
const WORD: Record<Status, string> = {
  ok: 'Certo',
  warn: 'Atenção',
  fail: 'Com problema',
  info: 'Para depois',
};

const has = (name: string) => Boolean(process.env[name]?.trim());
const asaasProduction = ['production', 'prod'].includes((process.env.ASAAS_ENV || 'sandbox').toLowerCase());

export default async function InternoSaude() {
  const { db } = await requireAdmin();
  const started = Date.now();
  const ping = await db.from('accounts').select('id', { count: 'exact', head: true });
  const latency = Date.now() - started;

  // Cada migração deixa algo que dá para conferir sem mexer em nada.
  const probes: [string, PromiseLike<{ error: unknown }>][] = [
    ['0001 e 0002 (contas, lojas e login)', db.from('sessions').select('token_hash', { head: true, count: 'exact' })],
    ['0003 (WhatsApp da loja)', db.from('stores').select('whatsapp').limit(1)],
    ['0004 (página da loja)', db.from('stores').select('hero_style, font, highlights').limit(1)],
    ['0005 (configurações da conta)', db.from('accounts').select('preferences, phone').limit(1)],
    [
      '0006 (visitas e números do painel)',
      db.rpc('store_stats', {
        p_account: '00000000-0000-0000-0000-000000000000',
        p_days: 1,
      }),
    ],
    ['0007 (painel interno)', db.rpc('interno_daily', { p_days: 1 })],
    ['0008 (escolha do plano)', db.from('accounts').select('plan_chosen_at').limit(1)],
    ['0009 (senha nova e vendas da Shopee)', db.from('password_resets').select('token_hash', { head: true, count: 'exact' })],
    ['0010 (assinatura pelo Asaas)', db.from('subscriptions').select('account_id', { head: true, count: 'exact' })],
    ['0012 (descrição dos produtos pela IA)', db.from('products').select('description').limit(1)],
    ['0013 (registros de acesso, Marco Civil)', db.from('access_logs').select('id', { head: true, count: 'exact' })],
    ['0014 (loja do vendedor no Mercado Livre)', db.from('seller_listings').select('external_id', { head: true, count: 'exact' })],
    ['0016 (vídeos com IA)', db.from('ai_videos').select('id', { head: true, count: 'exact' })],
    ['0017 (lugar e detalhes da cena dos vídeos)', db.from('ai_videos').select('scene', { head: true, count: 'exact' })],
    ['0019 (nota do Google das lojas)', db.from('store_pagespeed').select('store_id', { head: true, count: 'exact' })],
    ['0020 (plano Inicial e assinatura anual)', db.from('subscriptions').select('cycle', { head: true, count: 'exact' })],
  ];
  const results = await Promise.all(probes.map(([, p]) => p));
  const migrations: Check[] = probes.map(([label], i) => ({
    label: `Migração ${label}`,
    status: results[i].error ? 'fail' : 'ok',
    detail: results[i].error ? 'Ainda não rodou. Rode o arquivo no SQL Editor do Supabase.' : 'Aplicada.',
  }));

  const bucket = await db.storage.getBucket('lojas');
  const now = new Date().toISOString();
  const [expired, active, locked] = await Promise.all([
    countOf(db.from('sessions').select('*', { count: 'exact', head: true }).lt('expires_at', now)),
    countOf(db.from('sessions').select('*', { count: 'exact', head: true }).gte('expires_at', now)),
    countOf(db.from('accounts').select('*', { count: 'exact', head: true }).gt('locked_until', now)),
  ]);

  const checks: Check[] = [
    {
      label: 'Banco de dados',
      status: ping.error ? 'fail' : latency > 1500 ? 'warn' : 'ok',
      detail: ping.error ? `Não respondeu: ${ping.error.message}` : `Respondeu em ${latency} ms.`,
    },
    ...migrations,
    {
      label: 'Fotos das lojas (Storage)',
      status: bucket.error ? 'fail' : bucket.data?.public ? 'ok' : 'warn',
      detail: bucket.error
        ? 'O bucket "lojas" não existe. Ele é criado pela migração 0004.'
        : bucket.data?.public
          ? 'Bucket "lojas" pronto e público.'
          : 'O bucket "lojas" existe, mas não está público: as fotos não vão aparecer na loja.',
    },
    {
      label: 'Endereço do site',
      status: has('NEXT_PUBLIC_APP_URL') ? 'ok' : 'warn',
      detail: has('NEXT_PUBLIC_APP_URL') ? process.env.NEXT_PUBLIC_APP_URL! : 'NEXT_PUBLIC_APP_URL vazio: links e Google usam sales.domutech.digital.',
    },
    {
      label: 'IA (Gemini)',
      status: has('GEMINI_API_KEY') ? 'ok' : 'warn',
      detail: has('GEMINI_API_KEY') ? 'Chave configurada: textos e imagens da loja saem da IA.' : 'Sem GEMINI_API_KEY: a criação de loja usa textos prontos e fotos da biblioteca.',
    },
    {
      label: 'E-mails',
      status: emailProvider() ? 'ok' : 'warn',
      detail: emailProvider()
        ? `Ligado pelo ${emailProvider() === 'smtp' ? `SMTP (${process.env.SMTP_HOST})` : 'Resend'}. Boas-vindas, senha nova e aviso de senha trocada saem de ${EMAIL_FROM}.`
        : 'Sem SMTP_HOST/SMTP_USER/SMTP_PASS (nem RESEND_API_KEY): os e-mails de boas-vindas e de senha nova não são enviados (o resto funciona).',
    },
    {
      label: 'Loja no Google: nota (PageSpeed)',
      status: has('PAGESPEED_API_KEY') ? 'ok' : 'warn',
      detail: has('PAGESPEED_API_KEY')
        ? 'Ligada: cada loja vê a nota do Google dela, no celular e no computador.'
        : 'Sem PAGESPEED_API_KEY: a tela "Loja no Google" mostra só as dicas, sem a nota.',
    },
    {
      label: 'Loja no Google: buscas (Search Console)',
      status: has('GOOGLE_SERVICE_ACCOUNT_JSON') || has('GOOGLE_OAUTH_REFRESH_TOKEN') ? 'ok' : 'warn',
      detail:
        has('GOOGLE_SERVICE_ACCOUNT_JSON') || has('GOOGLE_OAUTH_REFRESH_TOKEN')
          ? `Ligado na propriedade ${process.env.GSC_SITE_URL || 'sc-domain:domutech.digital'}: cada loja vê as buscas das páginas dela.`
          : 'Sem GOOGLE_SERVICE_ACCOUNT_JSON (nem GOOGLE_OAUTH_*): a tela "Loja no Google" não mostra as buscas.',
    },
    {
      label: 'Sincronização automática (Vercel Cron)',
      status: has('CRON_SECRET') ? 'ok' : 'warn',
      detail: has('CRON_SECRET')
        ? 'A cada 6 horas: vendas dos últimos 7 dias e preços de quem conectou a Shopee.'
        : 'Sem CRON_SECRET: a sincronização agendada não roda (o botão "Atualizar vendas agora" continua funcionando).',
    },
    {
      label: 'Mercado Livre (app de desenvolvedor)',
      status: has('ML_CLIENT_ID') && has('ML_CLIENT_SECRET') ? 'ok' : 'warn',
      detail:
        has('ML_CLIENT_ID') && has('ML_CLIENT_SECRET')
          ? 'Ligado: link colado do Mercado Livre traz nome, preço e foto pela API.'
          : 'Sem ML_CLIENT_ID/ML_CLIENT_SECRET: link do Mercado Livre entra, mas nome e preço são digitados à mão.',
    },
    {
      label: 'Cifra de chaves (CREDENTIALS_KEY)',
      status: has('CREDENTIALS_KEY') ? 'ok' : 'warn',
      detail: has('CREDENTIALS_KEY')
        ? 'Pronta: dá para guardar App ID/Secret da Shopee (e de outros programas depois).'
        : 'Sem CREDENTIALS_KEY: conectar a Shopee no painel não grava as chaves.',
    },
    {
      label: 'Shopee Afiliados',
      status: has('CREDENTIALS_KEY') ? 'ok' : 'info',
      detail: has('CREDENTIALS_KEY')
        ? 'Cada conta cola App ID e Secret em Programas: produtos em alta e busca com o link dela, link colado preenchido sozinho, vendas e preços sincronizados.'
        : 'Integração pronta no código. Falta CREDENTIALS_KEY e a pessoa pedir acesso no portal Open API da Shopee.',
    },
    {
      label: 'Shopee: chave da Domu (só leitura)',
      status: has('SHOPEE_AFFILIATE_APP_ID') && has('SHOPEE_AFFILIATE_SECRET') ? 'ok' : 'warn',
      detail:
        has('SHOPEE_AFFILIATE_APP_ID') && has('SHOPEE_AFFILIATE_SECRET')
          ? 'Quem ainda não conectou a Shopee já vê o "Em alta" e tem nome, preço e foto do link colado (com link comum, trocado sozinho ao conectar).'
          : 'Sem SHOPEE_AFFILIATE_APP_ID/SECRET: quem não conectou a Shopee não vê o "Em alta" e digita nome e preço à mão.',
    },
    {
      label: 'PainelDomu (atendente e disparos)',
      status: 'info',
      detail: has('DOMU_PANEL_URL') ? 'Endereço no .env, mas a ligação ainda não foi feita.' : 'Ligação com o PainelDomu ainda não feita.',
    },
    {
      label: 'Cobrança da assinatura (Asaas)',
      status: !has('ASAAS_API_KEY') ? 'info' : has('ASAAS_WEBHOOK_TOKEN') ? 'ok' : 'warn',
      detail: !has('ASAAS_API_KEY')
        ? 'Desligada (sem ASAAS_API_KEY): o plano é escolhido sem pagar e trocado à mão em Contas.'
        : `Ligada no ${asaasProduction ? 'Asaas de produção (cobranças de verdade)' : 'sandbox do Asaas (teste, sem dinheiro de verdade)'}.${
            has('ASAAS_WEBHOOK_TOKEN') ? ' Webhook protegido por token.' : ' Falta ASAAS_WEBHOOK_TOKEN: sem ele o aviso de pagamento do Asaas é recusado.'
          }`,
    },
  ];
  const fails = checks.filter((c) => c.status === 'fail').length;
  const warns = checks.filter((c) => c.status === 'warn').length;

  return (
    <>
      <PageHeader
        title="Saúde do sistema"
        subtitle={
          fails
            ? `${fails} ${fails === 1 ? 'item com problema' : 'itens com problema'}.`
            : warns
              ? `Tudo funcionando, ${warns} ${warns === 1 ? 'ponto' : 'pontos'} de atenção.`
              : 'Tudo funcionando.'
        }
      />
      <div className="grid gap-4 xl:grid-cols-[minmax(0,1fr)_360px]">
        <section className="panel">
          <ul className="divide-y divide-slate-100">
            {checks.map((c) => (
              <li key={c.label} className="flex gap-3 px-5 py-4">
                {ICON[c.status]}
                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-baseline justify-between gap-2">
                    <p className="font-semibold text-domu-navy">{c.label}</p>
                    <span className="text-xs font-semibold text-slate-500">{WORD[c.status]}</span>
                  </div>
                  <p className="mt-0.5 break-words text-sm text-slate-600">{c.detail}</p>
                </div>
              </li>
            ))}
          </ul>
        </section>

        <section className="panel h-fit p-5">
          <PanelTitle title="Sessões" hint="Aparelhos conectados em todas as contas." />
          <dl className="mt-4 grid gap-2 text-sm">
            <div className="flex justify-between">
              <dt className="text-slate-600">Conectados agora</dt>
              <dd className="font-semibold tabular-nums text-domu-navy">{int(active)}</dd>
            </div>
            <div className="flex justify-between">
              <dt className="text-slate-600">Sessões vencidas guardadas</dt>
              <dd className="font-semibold tabular-nums text-domu-navy">{int(expired)}</dd>
            </div>
            <div className="flex justify-between">
              <dt className="text-slate-600">Contas travadas por senha</dt>
              <dd className="font-semibold tabular-nums text-domu-navy">{int(locked)}</dd>
            </div>
          </dl>
          <div className="mt-4">
            <ActionButton action={cleanExpiredSessionsAction} label="Apagar sessões vencidas" />
          </div>
        </section>
      </div>
    </>
  );
}
