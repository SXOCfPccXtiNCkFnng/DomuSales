import type { MetadataRoute } from 'next';
import { absolute } from '@/lib/seo';

/** O Google pode ler as lojas e os produtos; painel, login e links de saída ficam de fora. */
export default function robots(): MetadataRoute.Robots {
  return {
    rules: [{ userAgent: '*', allow: '/', disallow: ['/painel', '/entrar', '/cadastro', '/r/', '/api/', '/esqueci-senha', '/redefinir-senha', '/escolher-plano'] }],
    sitemap: absolute('/sitemap.xml'),
  };
}
