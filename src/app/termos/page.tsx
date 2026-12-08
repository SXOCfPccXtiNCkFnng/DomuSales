import type { Metadata } from 'next';
import LegalPage, { LEGAL_CONTACT, type LegalSection } from '@/components/LegalPage';

export const metadata: Metadata = {
  title: 'Termos de uso · Domu Sales',
  description: 'As regras para usar a Domu Sales: conta, lojas, produtos, links de afiliado, planos e responsabilidades.',
};

// Rascunho: revisar com um advogado antes de lançar.
const SECTIONS: LegalSection[] = [
  {
    title: 'O que é a Domu Sales',
    body: [
      'A Domu Sales é um serviço da Domu Tech que monta e hospeda lojas online. Na loja entram produtos de lojas parceiras (como Shopee, Mercado Livre e Amazon), pelos links de afiliado da própria pessoa, e produtos que ela mesma vende, com pedido pelo WhatsApp.',
      'A Domu Sales não vende os produtos, não recebe pagamentos dos clientes da loja e não faz entregas. Quem vende é a loja parceira ou a própria dona da loja.',
    ],
  },
  {
    title: 'Sua conta',
    body: [
      'Para criar uma conta você precisa ter 18 anos ou mais e informar dados verdadeiros. A senha é sua: não compartilhe. O que for feito com a sua conta é de sua responsabilidade.',
      'Se perceber um acesso que não foi você, troque a senha e saia dos outros aparelhos em Configurações.',
    ],
  },
  {
    title: 'Sua loja e seus produtos',
    body: [
      'Você é responsável pelo que coloca na loja: nomes, fotos, preços, textos e links. Não é permitido usar a Domu Sales para:',
      [
        'vender produtos ilegais, falsificados, armas, drogas, medicamentos sem permissão ou qualquer coisa proibida por lei;',
        'enganar clientes, com preço falso, promessa que não pode cumprir ou se passar por outra marca ou pessoa;',
        'usar fotos, marcas ou textos de outras pessoas sem ter o direito de usar;',
        'enviar spam ou tentar burlar as regras dos programas de afiliados.',
      ],
      'Podemos tirar do ar uma loja ou um produto que quebre estas regras, e avisamos você pelo e-mail da conta.',
    ],
  },
  {
    title: 'Links de afiliado e comissões',
    body: [
      'As comissões são pagas pelos programas de afiliados (Shopee, Mercado Livre, Amazon e outros), seguindo as regras de cada um. A Domu Sales não paga comissão e não garante que o programa vá pagar.',
      'Você precisa seguir as regras do programa em que é afiliado, inclusive avisar os clientes de que ganha comissão. A loja já mostra esse aviso no rodapé.',
      'Os números de cliques e vendas do painel ajudam você a acompanhar a loja. O valor oficial da comissão é o que aparece no painel de cada programa.',
    ],
  },
  {
    title: 'Pedidos dos seus produtos',
    body: [
      'Nos produtos que você mesma vende, o cliente manda o pedido pelo WhatsApp da loja. A combinação de pagamento, entrega, troca e devolução é entre você e o cliente, seguindo o Código de Defesa do Consumidor.',
    ],
  },
  {
    title: 'Planos e pagamento',
    body: [
      'Os planos e os preços estão na página inicial. Cada plano libera um número de lojas e de produtos. Se o plano mudar de preço, avisamos com pelo menos 30 dias de antecedência.',
      'Você pode cancelar quando quiser. Ao cancelar, a loja fica no ar até o fim do período já pago.',
    ],
  },
  {
    title: 'Inteligência artificial',
    body: [
      'A Domu Sales usa IA para sugerir textos, imagens e dicas. As sugestões podem ter erros: confira antes de publicar. O que você publica na loja é de sua responsabilidade.',
    ],
  },
  {
    title: 'Disponibilidade do serviço',
    body: [
      'Trabalhamos para a Domu Sales ficar no ar o tempo todo, mas pode haver pausas para manutenção ou falhas fora do nosso controle. Não nos responsabilizamos por vendas ou comissões perdidas nesses momentos.',
    ],
  },
  {
    title: 'Encerrar a conta',
    body: [
      'Você pode excluir a conta a qualquer momento em Configurações. As lojas saem do ar na hora e os dados são apagados, como explicado na Política de Privacidade.',
    ],
  },
  {
    title: 'Mudanças nestes termos',
    body: [
      `Se estes termos mudarem, avisamos pelo e-mail da conta antes de a mudança valer. Dúvidas sobre os termos: ${LEGAL_CONTACT}.`,
      'Estes termos seguem as leis do Brasil.',
    ],
  },
];

export default function TermosPage() {
  return (
    <LegalPage
      title="Termos de uso"
      intro="As regras para usar a Domu Sales, escritas do jeito mais simples possível. Ao criar a conta, você concorda com elas."
      sections={SECTIONS}
      other={{ href: '/privacidade', label: 'Política de privacidade' }}
    />
  );
}
