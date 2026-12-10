import { NextRequest, NextResponse } from 'next/server';
import { supabaseAdmin } from '@/lib/supabase';
import { isPanelRequest } from '@/lib/painel-domu/client';
import { productPath, SITE_URL } from '@/lib/seo';
import { clickHref } from '@/lib/track';
import { whatsappAllowed } from '@/lib/painel-domu/access';

export const dynamic = 'force-dynamic';

type Row = {
  id: string;
  title: string;
  price: number | string | null;
  old_price: number | string | null;
  category: string | null;
  channel: string;
  description?: string | null;
  store_products: { stores: { slug: string; name: string; published: boolean } | null }[] | null;
};

/**
 * PainelDomu → catálogo das lojas no ar de uma conta, para a atendente de IA do WhatsApp.
 * Produto de parceira leva o link de clique (/r/, conta como origem "whatsapp"); produto próprio
 * leva a página do produto. Só com a chave da ponte (DOMU_PANEL_API_KEY).
 */
export async function GET(req: NextRequest) {
  if (!isPanelRequest(req.headers.get('authorization'))) return NextResponse.json({ ok: false }, { status: 401 });
  const account = req.nextUrl.searchParams.get('account') ?? '';
  if (!/^[0-9a-f-]{36}$/i.test(account)) return NextResponse.json({ ok: false, error: 'Conta inválida.' }, { status: 400 });
  const db = supabaseAdmin();
  if (!db) return NextResponse.json({ ok: false, error: 'Banco não configurado.' }, { status: 503 });

  const [{ data: owner }, { data: stores }] = await Promise.all([
    db.from('accounts').select('name').eq('id', account).maybeSingle<{ name: string }>(),
    db.from('stores').select('slug, name, about').eq('account_id', account).eq('published', true).returns<{ slug: string; name: string; about: string | null }[]>(),
  ]);
  if (!owner) return NextResponse.json({ ok: false, error: 'Conta não encontrada.' }, { status: 404 });

  const select = (extra: string) =>
    db
      .from('products')
      .select(`id, title, price, old_price, category, channel${extra}, store_products(stores(slug, name, published))`)
      .eq('account_id', account)
      .order('created_at', { ascending: false })
      .limit(1000)
      .returns<Row[]>();
  let { data: rows, error } = await select(', description');
  if (error?.code === '42703') ({ data: rows } = await select(''));

  const products = (rows ?? []).flatMap((p) => {
    const store = (p.store_products ?? []).map((sp) => sp.stores).find((s) => s?.published);
    if (!store) return [];
    const own = p.channel === 'ESTOQUE_PROPRIO';
    return [
      {
        id: p.id,
        title: p.title,
        price: p.price != null ? Number(p.price) : null,
        oldPrice: p.old_price != null ? Number(p.old_price) : null,
        category: p.category,
        own,
        link: own ? `${SITE_URL}${productPath(store, p)}` : `${SITE_URL}${clickHref(p.id, store.slug, 'whatsapp')}`,
        description: p.description ?? null,
        store: store.name,
      },
    ];
  });

  const access = await whatsappAllowed(account);
  return NextResponse.json({
    allowed: access.allowed,
    owner: owner.name,
    stores: (stores ?? []).map((s) => ({ name: s.name, slug: s.slug, url: `${SITE_URL}/${s.slug}`, about: s.about })),
    products,
  });
}
