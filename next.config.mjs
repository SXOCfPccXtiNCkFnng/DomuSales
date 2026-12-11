/** @type {import('next').NextConfig} */
const nextConfig = {
  // Envio da imagem de fundo da loja pelo painel (a foto já chega reduzida pelo navegador, até 3 MB).
  experimental: { serverActions: { bodySizeLimit: '4mb' } },
  // Cabeçalhos de segurança em todas as páginas (a Shopee pede nota "A" de segurança no site). Sem CSP de scripts
  // de propósito: o popup da Meta, o Asaas e as fotos de fora quebrariam; só impede a página de ser aberta dentro de outro site.
  async headers() {
    return [
      {
        source: '/:path*',
        headers: [
          { key: 'X-Content-Type-Options', value: 'nosniff' },
          { key: 'X-Frame-Options', value: 'SAMEORIGIN' },
          { key: 'Content-Security-Policy', value: "frame-ancestors 'self'; base-uri 'self'; object-src 'none'" },
          { key: 'Referrer-Policy', value: 'strict-origin-when-cross-origin' },
          { key: 'Permissions-Policy', value: 'camera=(), microphone=(), geolocation=()' },
        ],
      },
    ];
  },
  images: {
    remotePatterns: [
      { protocol: 'https', hostname: 'http2.mlstatic.com' },
      { protocol: 'https', hostname: '**.susercontent.com' },
      { protocol: 'https', hostname: 'cf.shopee.com.br' },
      { protocol: 'https', hostname: '**.shopee.com.br' },
    ],
  },
};

export default nextConfig;
