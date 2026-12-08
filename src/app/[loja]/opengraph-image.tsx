import { ImageResponse } from 'next/og';
import { CHANNEL_LABELS } from '@/lib/channels';
import { isOwn } from '@/lib/demo';
import { getPublicStore } from '@/lib/store/queries';
import { SITE_URL } from '@/lib/seo';

/** Imagem que aparece quando o link da loja é colado no WhatsApp, Instagram, Facebook etc. */
export const size = { width: 1200, height: 630 };
export const contentType = 'image/png';
export const alt = 'Loja criada com Domu Sales';

const initials = (name: string) =>
  name
    .split(' ')
    .filter((w) => w.length > 2)
    .slice(0, 2)
    .map((w) => w[0])
    .join('')
    .toUpperCase() || name.charAt(0).toUpperCase();

export default async function Image({ params }: { params: Promise<{ loja: string }> }) {
  const { loja } = await params;
  const found = await getPublicStore(loja);
  const store = found?.store;
  const products = found?.products ?? [];
  const c = store?.color ?? '#0560F0';
  const name = store?.name ?? 'Domu Sales';
  const headline = store?.headline?.trim() || store?.tagline?.trim() || 'Loja online';
  const partners = [...new Set(products.filter((p) => !isOwn(p)).map((p) => CHANNEL_LABELS[p.channel]))].slice(0, 2);
  const host = SITE_URL.replace(/^https?:\/\//, '');

  return new ImageResponse(
    (
      <div
        style={{
          width: '100%',
          height: '100%',
          display: 'flex',
          flexDirection: 'column',
          justifyContent: 'space-between',
          padding: '64px 72px',
          color: 'white',
          background: `radial-gradient(70% 90% at 100% 0%, ${c}, #0B0C10 70%)`,
        }}
      >
        <div style={{ display: 'flex', alignItems: 'center', gap: 20 }}>
          <div style={{ width: 72, height: 72, borderRadius: 14, background: c, display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 28, fontWeight: 800 }}>
            {initials(name)}
          </div>
          <div style={{ fontSize: 34, fontWeight: 700 }}>{name}</div>
        </div>
        <div style={{ display: 'flex', fontSize: headline.length > 50 ? 64 : 76, fontWeight: 800, lineHeight: 1.05, letterSpacing: -2, maxWidth: 1000 }}>{headline}</div>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 32, fontSize: 24, color: 'rgba(255,255,255,.75)', whiteSpace: 'nowrap' }}>
          <div style={{ display: 'flex' }}>
            {products.length > 0 ? `${products.length} produtos${partners.length ? ` · ${partners.join(', ')}` : ''}` : 'Loja online'}
          </div>
          <div style={{ display: 'flex' }}>
            {host}/{loja}
          </div>
        </div>
      </div>
    ),
    size,
  );
}
