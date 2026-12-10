import { NextRequest, NextResponse } from 'next/server';
import { timingSafeEqual } from 'node:crypto';
import { supabaseAdmin } from '@/lib/supabase';
import { open } from '@/lib/crypto/secret-box';
import { syncShopeeAccount } from '@/lib/shopee/sync';
import type { ShopeeCreds } from '@/lib/shopee/affiliate';
import { purgeOldAccessLogs } from '@/lib/audit/log';
import { syncMlSeller } from '@/lib/mercadolivre/sync';
import { mlSellerConfigured } from '@/lib/mercadolivre/seller';
import { shopeeSellerConfigured } from '@/lib/shopee/seller';
import { syncShopeeSeller } from '@/lib/shopee/seller-sync';

export const dynamic = 'force-dynamic';
export const maxDuration = 300;

/**
 * Tarefa agendada da Vercel (vercel.json): traz as vendas dos últimos 7 dias e atualiza os
 * preços de quem conectou a Shopee e da loja do vendedor no Mercado Livre. Também apaga os registros de acesso com mais de 6 meses. A Vercel manda "Authorization: Bearer <CRON_SECRET>".
 */
export async function GET(req: NextRequest) {
  const secret = process.env.CRON_SECRET ?? '';
  const got = req.headers.get('authorization') ?? '';
  const want = `Bearer ${secret}`;
  if (!secret || got.length !== want.length || !timingSafeEqual(Buffer.from(got), Buffer.from(want))) {
    return NextResponse.json({ ok: false }, { status: 401 });
  }
  const db = supabaseAdmin();
  if (!db) return NextResponse.json({ ok: false, error: 'Banco não configurado.' }, { status: 503 });

  const started = Date.now();
  const { data: rows } = await db
    .from('affiliate_accounts')
    .select('account_id, credentials')
    .eq('channel', 'SHOPEE')
    .eq('sync_status', 'CONNECTED')
    .not('credentials', 'is', null)
    .order('last_sync_at', { ascending: true, nullsFirst: true })
    .limit(200)
    .returns<{ account_id: string; credentials: string }[]>();

  const summary = { accounts: 0, sales: 0, prices: 0, errors: 0, oldLogs: 0, mlAccounts: 0, mlListings: 0, shopeeShops: 0, shopeeListings: 0 };
  summary.oldLogs = await purgeOldAccessLogs().catch(() => 0);
  for (const r of rows ?? []) {
    // Deixa folga antes do limite de 5 minutos da função; o resto fica para a próxima rodada.
    if (Date.now() - started > 240_000) break;
    let creds: ShopeeCreds;
    try {
      creds = JSON.parse(open(r.credentials)) as ShopeeCreds;
    } catch {
      summary.errors++;
      continue;
    }
    const res = await syncShopeeAccount(db, r.account_id, creds, { days: 7 });
    summary.accounts++;
    summary.sales += res.sales;
    summary.prices += res.prices;
    if (res.error) summary.errors++;
  }
  // Loja do vendedor no Mercado Livre (as que estão há mais tempo sem atualizar primeiro).
  if (mlSellerConfigured()) {
    const { data: sellers } = await db
      .from('seller_connections')
      .select('account_id')
      .eq('provider', 'MERCADO_LIVRE')
      .eq('status', 'CONNECTED')
      .order('last_sync_at', { ascending: true, nullsFirst: true })
      .limit(200)
      .returns<{ account_id: string }[]>();
    for (const s of sellers ?? []) {
      if (Date.now() - started > 270_000) break;
      const res = await syncMlSeller(db, s.account_id, { days: 7 });
      summary.mlAccounts++;
      summary.mlListings += res.listings;
      summary.sales += res.sales;
      if (res.error) summary.errors++;
    }
  }
  // Loja do vendedor na Shopee (mesma ordem: as mais antigas primeiro).
  if (shopeeSellerConfigured()) {
    const { data: shops } = await db
      .from('seller_connections')
      .select('account_id')
      .eq('provider', 'SHOPEE')
      .eq('status', 'CONNECTED')
      .order('last_sync_at', { ascending: true, nullsFirst: true })
      .limit(200)
      .returns<{ account_id: string }[]>();
    for (const s of shops ?? []) {
      if (Date.now() - started > 280_000) break;
      const res = await syncShopeeSeller(db, s.account_id, { days: 7 });
      summary.shopeeShops++;
      summary.shopeeListings += res.listings;
      summary.sales += res.sales;
      if (res.error) summary.errors++;
    }
  }
  return NextResponse.json({ ok: true, ...summary });
}
