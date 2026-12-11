import 'server-only';
import type { Account } from '@/lib/auth/session';
import { getPrograms } from '@/lib/painel/queries';
import { getSellerState } from '@/lib/seller/queries';

/** Uma integração da conta, para a lista em Configurações → Conexões. */
export type Integration = {
  name: string;
  detail: string;
  /** on = ligada; off = a pessoa ainda não ligou; dev = em desenvolvimento (aguarda a aprovação da plataforma). */
  status: 'on' | 'off' | 'dev';
  label: string;
  href: string;
};

/** O que liga a conta a outros serviços, com a situação de cada um (programas de afiliados e lojas de vendedor). */
export async function getIntegrations(account: Account | null): Promise<Integration[]> {
  const [programs, ml, shopee] = await Promise.all([getPrograms(account), getSellerState(account, 'MERCADO_LIVRE'), getSellerState(account, 'SHOPEE')]);
  const conn = programs.connections;
  const tag = (ch: string) => Boolean(programs.tags[ch]);

  const shopeeAff: Integration =
    conn.SHOPEE?.status === 'CONNECTED'
      ? { name: 'Shopee Afiliados', detail: 'API de afiliados conectada: links, produtos em alta e vendas.', status: 'on', label: 'Conectada (API)', href: '/painel/programas' }
      : tag('SHOPEE')
        ? {
            name: 'Shopee Afiliados',
            detail: 'ID de afiliado salvo: os links da Shopee saem com o seu rastreio.',
            status: 'on',
            label: 'Ativa (ID de afiliado)',
            href: '/painel/programas',
          }
        : { name: 'Shopee Afiliados', detail: 'Cole um link do portal de afiliados ou conecte a API.', status: 'off', label: 'Não conectada', href: '/painel/programas' };

  const seller = (s: typeof ml, name: string, origin: string): Integration =>
    s.connected
      ? {
          name,
          detail: `Anúncios e pedidos da sua loja${s.nickname ? ` (${s.nickname})` : ''}, atualizados a cada 6 horas.`,
          status: 'on',
          label: 'Conectada',
          href: `/painel/produtos?origem=${origin}`,
        }
      : s.configured
        ? { name, detail: 'Entre com a sua conta de vendedor para trazer anúncios e pedidos.', status: 'off', label: 'Não conectada', href: `/painel/produtos?origem=${origin}` }
        : {
            name,
            detail: 'Anúncios e pedidos da sua loja de vendedor. Integração pronta, aguardando a aprovação da plataforma.',
            status: 'dev',
            label: 'Em desenvolvimento',
            href: `/painel/produtos?origem=${origin}`,
          };

  return [
    shopeeAff,
    tag('MERCADO_LIVRE')
      ? {
          name: 'Mercado Livre Afiliados',
          detail: 'Etiqueta de afiliado salva: os links do Mercado Livre saem com o seu rastreio.',
          status: 'on',
          label: 'Ativa (etiqueta)',
          href: '/painel/programas',
        }
      : {
          name: 'Mercado Livre Afiliados',
          detail: 'Cole um link gerado no portal de afiliados do Mercado Livre.',
          status: 'off',
          label: 'Não conectada',
          href: '/painel/programas',
        },
    tag('AMAZON')
      ? { name: 'Amazon Associados', detail: 'Tag de associado salva: os links da Amazon saem com o seu rastreio.', status: 'on', label: 'Ativa (tag)', href: '/painel/programas' }
      : { name: 'Amazon Associados', detail: 'Coloque a sua tag de associado (sualoja-20).', status: 'off', label: 'Não conectada', href: '/painel/programas' },
    seller(shopee, 'Shopee: loja do vendedor (Open Platform)', 'shopee'),
    seller(ml, 'Mercado Livre: loja do vendedor', 'ml'),
  ];
}
