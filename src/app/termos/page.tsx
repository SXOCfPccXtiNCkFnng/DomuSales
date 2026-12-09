import type { Metadata } from 'next';
import LegalPage, { LEGAL_CONTACT, type LegalSection } from '@/components/LegalPage';

export const metadata: Metadata = {
  title: 'Termos de uso · Domu Sales',
  description: 'As regras para usar a Domu Sales: conta, lojas, produtos, links de afiliado, conexões com os programas, planos, pagamento e responsabilidades.',
};

// Revisado em dez/2026. Ainda vale passar por um advogado antes de escalar (ver CLAUDE.md).
const SECTIONS: LegalSection[] = [
  {
    title: 'O que é a Domu Sales',
    body: [
      'A Domu Sales é um serviço da Domu Tech que monta e hospeda lojas online. Na loja entram produtos de lojas parceiras (como Shopee, Mercado Livre e Amazon), pelos links de afiliado da própria pessoa, e produtos que ela mesma vende, com pedido pelo WhatsApp.',
      'A Domu Sales é a ferramenta: não vende os produtos, não recebe o pagamento dos clientes da loja, não faz entregas e não é parte da venda. Quem vende é a loja parceira ou a própria dona da loja.',
      'Nestes termos, "você" é quem tem a conta. "Cliente" é quem visita e compra na sua loja. "Programa" é o programa de afiliados de uma loja parceira.',
    ],
  },
  {
    title: 'Sua conta',
    body: [
      'Para criar uma conta você precisa ter 18 anos ou mais (ou ser uma empresa) e informar dados verdadeiros. Uma pessoa pode ter mais de uma conta, mas cada uma segue o seu próprio plano.',
      'A senha é sua: não compartilhe. O que for feito com a sua conta é de sua responsabilidade. Se esquecer a senha, crie uma nova pelo link "Esqueci minha senha", que chega no e-mail da conta.',
      'Se perceber um acesso que não foi você, troque a senha e saia dos outros aparelhos em Configurações, e avise a gente.',
    ],
  },
  {
    title: 'Sua loja e seus produtos',
    body: [
      'Você é responsável pelo que coloca na loja: nomes, fotos, preços, textos e links, inclusive o que foi sugerido pela IA ou preenchido sozinho a partir de um link. Confira antes de publicar.',
      'Não é permitido usar a Domu Sales para:',
      [
        'vender produtos ilegais, falsificados, armas, drogas, medicamentos sem autorização, conteúdo adulto ou qualquer coisa proibida por lei ou pelos programas;',
        'enganar clientes, com preço falso, promessa que não pode cumprir ou se passar por outra marca, loja ou pessoa;',
        'usar fotos, marcas ou textos de outras pessoas sem ter o direito de usar;',
        'enviar spam, comprar cliques, gerar cliques ou compras falsas, ou tentar burlar as regras dos programas;',
        'atacar, sobrecarregar ou tentar acessar partes do sistema que não são suas.',
      ],
      'Podemos tirar do ar uma loja ou um produto que quebre estas regras, ou que receba denúncia com indícios fortes. Avisamos pelo e-mail da conta e explicamos o motivo. Em casos graves ou repetidos, a conta pode ser encerrada.',
    ],
  },
  {
    title: 'Links de afiliado e comissões',
    body: [
      'As comissões são pagas pelos programas (Shopee, Mercado Livre, Amazon e outros), seguindo as regras de cada um. A Domu Sales não paga comissão, não intermedia esse pagamento e não garante que o programa vá aprovar uma venda.',
      'Você precisa estar aprovado no programa e seguir as regras dele, inclusive avisar os clientes de que ganha comissão. A loja já mostra esse aviso no rodapé.',
      'Os números de cliques e vendas do painel servem para você acompanhar a loja. O valor oficial da comissão é o que aparece no painel de cada programa.',
    ],
  },
  {
    title: 'Conexão com os programas',
    body: [
      'Alguns programas permitem conectar a sua conta de afiliado (por exemplo, a Shopee, com o App ID e o Secret do portal Open API). Ao conectar, você autoriza a Domu Sales a consultar, em seu nome, os produtos, os seus links de afiliado e o relatório das suas vendas e comissões nesse programa.',
      'Com a conexão, a Domu Sales pode: mostrar produtos em alta com o seu link, transformar links colados no seu link de afiliado, trazer suas vendas para o painel e atualizar sozinha o preço dos produtos da loja. O nome que você der a um produto continua o seu.',
      'As chaves ficam guardadas cifradas e são usadas só para isso. Você pode desconectar quando quiser em Programas. Se o programa mudar as regras dele ou desligar o acesso, a conexão pode parar de funcionar, e você continua podendo colar os links.',
    ],
  },
  {
    title: 'Pedidos dos seus produtos',
    body: [
      'Nos produtos que você mesma vende, o cliente monta o pedido na loja e manda pelo WhatsApp da loja. Pagamento, entrega, troca e devolução são combinados entre você e o cliente, e você responde por eles perante o cliente, seguindo o Código de Defesa do Consumidor.',
    ],
  },
  {
    title: 'Planos, pagamento e cancelamento',
    body: [
      'Os planos, o que cada um libera (lojas, produtos e recursos) e os preços estão na página inicial e em Configurações. Ao criar a conta você escolhe um plano.',
      'Quando a cobrança estiver ativa, a assinatura é mensal e cobrada por um parceiro de pagamento. Os dados do cartão ou do Pix ficam com esse parceiro, não com a Domu Sales.',
      'Se o preço mudar, avisamos pelo e-mail da conta com pelo menos 30 dias de antecedência, e o preço novo só vale a partir da cobrança seguinte.',
      'Você pode cancelar quando quiser, sem multa. A loja fica no ar até o fim do período já pago. Se um pagamento não for feito, avisamos por e-mail e, depois do prazo informado no aviso, as lojas podem ser pausadas até a situação ser resolvida.',
    ],
  },
  {
    title: 'Inteligência artificial',
    body: [
      'A Domu Sales usa IA para sugerir textos, imagens e dicas. As sugestões podem ter erros ou parecer com conteúdos que já existem: confira antes de publicar. O que vai para a loja é decisão sua e de sua responsabilidade.',
    ],
  },
  {
    title: 'E-mails que você recebe',
    body: [
      'Mandamos e-mails sobre a sua conta, como boas-vindas, link para criar senha nova, aviso de senha trocada e avisos de cobrança. Esses e-mails fazem parte do serviço.',
      'Resumos, dicas e novidades você liga ou desliga em Configurações › Avisos.',
    ],
  },
  {
    title: 'O que é de quem',
    body: [
      'O sistema, a marca e o visual da Domu Sales são da Domu Tech. Você recebe o direito de usá-los enquanto a conta existir, dentro destes termos.',
      'Os textos e as fotos que você envia continuam seus. Você autoriza a Domu Sales a guardar, mostrar e adaptar esse conteúdo (por exemplo, reduzir uma foto) só para a sua loja funcionar e aparecer no Google e nas redes.',
    ],
  },
  {
    title: 'Disponibilidade e limites de responsabilidade',
    body: [
      'Trabalhamos para a Domu Sales ficar no ar o tempo todo, mas pode haver pausas para manutenção ou falhas fora do nosso controle, inclusive nos programas parceiros, no WhatsApp ou na internet.',
      'Não respondemos por vendas ou comissões perdidas nessas pausas, por decisões dos programas (como recusar uma venda ou encerrar uma conta de afiliado) nem pelo que for combinado entre você e os seus clientes. Nada aqui tira os direitos que a lei garante a você como consumidor.',
    ],
  },
  {
    title: 'Encerrar a conta',
    body: ['Você pode excluir a conta a qualquer momento em Configurações. As lojas saem do ar na hora e os dados são apagados, como explica a Política de Privacidade.'],
  },
  {
    title: 'Mudanças e lei aplicável',
    body: [
      'Se estes termos mudarem, avisamos pelo e-mail da conta antes de a mudança valer. Continuar usando depois disso significa concordar com a versão nova; se não concordar, você pode cancelar.',
      'Estes termos seguem as leis do Brasil. Fica escolhido o foro da cidade onde você mora para resolver qualquer questão.',
      `Dúvidas, denúncias ou pedidos: ${LEGAL_CONTACT}.`,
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
