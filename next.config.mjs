/** @type {import('next').NextConfig} */
const nextConfig = {
  // Envio da imagem de fundo da loja pelo painel (a foto já chega reduzida pelo navegador, até 3 MB).
  experimental: { serverActions: { bodySizeLimit: '4mb' } },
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
