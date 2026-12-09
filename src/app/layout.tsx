import type { Metadata, Viewport } from 'next';
import { Inter, Instrument_Serif, Plus_Jakarta_Sans } from 'next/font/google';
import './globals.css';

const sans = Inter({ subsets: ['latin'], variable: '--font-sans', display: 'swap' });
const display = Plus_Jakarta_Sans({ subsets: ['latin'], variable: '--font-display', weight: ['600', '700', '800'], display: 'swap' });

const serif = Instrument_Serif({ subsets: ['latin'], variable: '--font-serif', weight: '400', style: ['normal', 'italic'], display: 'swap' });

const appUrl = process.env.NEXT_PUBLIC_APP_URL || 'https://sales.domutech.digital';

export const metadata: Metadata = {
  metadataBase: new URL(appUrl),
  title: 'Domu Sales · Sua loja online, sem precisar ter produto',
  description:
    'Monte sua loja online em minutos, sem precisar ter produto: venda os da Shopee, do Mercado Livre e da Amazon, e também os seus. A IA atende no WhatsApp e mostra o que está vendendo.',
  icons: { icon: '/logo-domu.png', apple: '/logo-domu.png' },
  openGraph: {
    title: 'Domu Sales · Sua loja online, sem precisar ter produto',
    description: 'Sua loja online no ar, sem precisar ter produto, com atendente de IA no WhatsApp e dicas do que vender.',
    url: appUrl,
    siteName: 'Domu Sales',
    locale: 'pt_BR',
    type: 'website',
  },
  // Google Search Console, método "Tag HTML": só o código do content="..." (opcional; pelo DNS não precisa).
  verification: process.env.GOOGLE_SITE_VERIFICATION ? { google: process.env.GOOGLE_SITE_VERIFICATION } : undefined,
};

export const viewport: Viewport = { themeColor: '#0B0C10' };

const THEME_SCRIPT = `try{var t=localStorage.getItem('domu-tema');if(t==='escuro'||(!t&&matchMedia('(prefers-color-scheme: dark)').matches))document.documentElement.classList.add('dark')}catch(e){}`;

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="pt-BR" className={`${sans.variable} ${display.variable} ${serif.variable}`} suppressHydrationWarning>
      <head>
        {/* Aplica o tema salvo (ou o do sistema) antes de pintar, para não piscar. */}
        <script dangerouslySetInnerHTML={{ __html: THEME_SCRIPT }} />
      </head>
      <body className="min-h-screen font-sans">{children}</body>
    </html>
  );
}
