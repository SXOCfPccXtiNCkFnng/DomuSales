import type { PageSpeedPair, SearchData, StoreFacts } from './types';

/**
 * Dicas para a loja aparecer melhor no Google, tiradas dos dados de verdade da loja:
 * o que está salvo nela, a nota do PageSpeed e as buscas do Search Console.
 * Só entra o que a pessoa consegue resolver; o que é do sistema fica com a Domu.
 */

export type GoogleTip = {
  /** fix: vale arrumar; idea: dá para ganhar mais; good: está indo bem. */
  tone: 'fix' | 'idea' | 'good';
  title: string;
  text: string;
  action?: { label: string; href: string };
};

const plural = (n: number, one: string, many: string) => `${n} ${n === 1 ? one : many}`;

export function googleTips(f: StoreFacts, ps: PageSpeedPair | null, search: SearchData | null): GoogleTip[] {
  const edit = `/painel/lojas/${f.slug}/editar`;
  const products = { label: 'Arrumar os produtos', href: `${edit}?passo=produtos` };
  const look = { label: 'Abrir visual e textos', href: `${edit}?passo=visual` };
  const tips: GoogleTip[] = [];

  if (!f.published) {
    tips.push({
      tone: 'fix',
      title: 'A loja está fora do ar',
      text: 'Enquanto a loja estiver fora do ar, o Google não consegue ver nem mostrar ela nas buscas.',
      action: { label: 'Ir para Minhas lojas', href: '/painel/lojas' },
    });
    return tips;
  }

  /* ---------- O que está salvo na loja ---------- */
  if (f.noPhoto > 0)
    tips.push({
      tone: 'fix',
      title: `${plural(f.noPhoto, 'produto está', 'produtos estão')} sem foto`,
      text: 'Produto sem foto quase não recebe clique, nem na loja nem no Google Imagens. Toque na miniatura do produto para enviar uma foto.',
      action: products,
    });
  if (f.productCount < 8)
    tips.push({
      tone: 'fix',
      title: f.productCount === 0 ? 'A loja ainda não tem produtos' : `Só ${plural(f.productCount, 'produto', 'produtos')} na loja`,
      text: 'Cada produto tem uma página própria no Google. Quanto mais produtos, mais buscas diferentes levam até a sua loja. Tente chegar a pelo menos 12.',
      action: products,
    });
  if (!f.hasHeadline || !f.hasAbout)
    tips.push({
      tone: 'fix',
      title: !f.hasHeadline && !f.hasAbout ? 'Falta a frase do topo e o "Sobre a loja"' : !f.hasHeadline ? 'Falta a frase do topo' : 'Falta o texto "Sobre a loja"',
      text: 'Esses textos ajudam o Google a entender do que é a sua loja e aparecem na descrição dela nas buscas. A IA escreve para você em um clique.',
      action: look,
    });
  if (f.noDescription > 0 && f.aiDescriptions)
    tips.push({
      tone: 'idea',
      title: `${plural(f.noDescription, 'produto ainda não tem', 'produtos ainda não têm')} descrição`,
      text: 'A descrição aparece na página do produto e no Google. A IA escreve sozinha: é só abrir a loja e salvar de novo.',
      action: { label: 'Abrir e salvar a loja', href: edit },
    });
  if (f.noCategory > 0 && f.productCount >= 4)
    tips.push({
      tone: 'idea',
      title: `${plural(f.noCategory, 'produto está', 'produtos estão')} sem categoria`,
      text: 'Com categoria, a loja ganha filtros e o Google entende melhor cada produto. Escolha uma categoria em cada produto.',
      action: products,
    });
  if (f.shortTitles > 0)
    tips.push({
      tone: 'idea',
      title: `${plural(f.shortTitles, 'produto tem', 'produtos têm')} nome curto demais`,
      text: 'As pessoas buscam do jeito que falam: "fone de ouvido sem fio bluetooth" aparece em muito mais buscas do que só "fone". Escreva o que o produto é, a marca e o modelo.',
      action: products,
    });
  if (f.longTitles > 0)
    tips.push({
      tone: 'idea',
      title: `${plural(f.longTitles, 'produto tem', 'produtos têm')} nome comprido demais`,
      text: 'O Google corta o nome depois de uns 60 caracteres. Deixe o mais importante no começo e tire repetições como "promoção" e "envio rápido".',
      action: products,
    });

  /* ---------- Nota do Google (PageSpeed) ---------- */
  const mobile = ps?.mobile;
  if (mobile) {
    const perf = mobile.scores.performance;
    if (perf !== null && perf < 50 && f.uploadedHero)
      tips.push({
        tone: 'fix',
        title: 'A loja está lenta no celular',
        text: 'A foto grande do topo é a primeira coisa que o celular baixa. Teste trocar por uma foto mais simples, ou deixe o topo sem foto: ele vira uma vitrine com os seus produtos, que abre mais rápido.',
        action: look,
      });
    if (perf !== null && perf >= 90) tips.push({ tone: 'good', title: 'A loja abre rápido no celular', text: `Nota ${perf} de 100 no celular. O Google prefere páginas rápidas.` });
    const seo = mobile.scores.seo;
    if (seo !== null && seo >= 90)
      tips.push({ tone: 'good', title: 'A loja está pronta para o Google', text: `Nota ${seo} de 100 em SEO: título, descrição e dados dos produtos estão no lugar.` });
  }

  /* ---------- Buscas (Search Console) ---------- */
  if (search) {
    const t = search.totals;
    if (t.impressions === 0) {
      tips.push({
        tone: 'idea',
        title: 'O Google ainda está conhecendo a sua loja',
        text: 'Loja nova leva de 2 a 4 semanas para começar a aparecer. Para acelerar, divulgue o link da loja no Instagram, no WhatsApp e nos grupos: visitas e links ajudam o Google a achar a loja.',
        action: { label: 'Divulgar a loja', href: '/painel/lojas' },
      });
    } else {
      if (t.impressions >= 100 && t.ctr < 0.02)
        tips.push({
          tone: 'fix',
          title: 'Muita gente vê a loja no Google e pouca gente clica',
          text: `A loja apareceu ${t.impressions.toLocaleString('pt-BR')} vezes e recebeu ${t.clicks.toLocaleString('pt-BR')} cliques. Nomes de produto claros, com preço bom e foto, chamam mais clique.`,
          action: products,
        });
      if (t.position > 10)
        tips.push({
          tone: 'idea',
          title: 'A loja aparece depois da primeira página',
          text: `Posição média ${t.position.toFixed(0).replace('.', ',')}. Quase ninguém passa da primeira página. Produtos com nomes iguais ao que as pessoas buscam e a descrição completa sobem mais rápido.`,
        });
      const top = search.queries.find((q) => q.impressions >= 10);
      if (top)
        tips.push({
          tone: 'idea',
          title: `As pessoas acham você buscando "${top.key}"`,
          text: 'Coloque mais produtos desse tipo e use essas palavras nos nomes: é o que o Google já liga à sua loja.',
          action: products,
        });
      const prev = search.previous.clicks;
      if (prev >= 5 && t.clicks > prev * 1.15)
        tips.push({ tone: 'good', title: 'Mais gente chegando pelo Google', text: `${t.clicks} cliques nos últimos 28 dias, contra ${prev} nos 28 anteriores.` });
    }
  }

  const order = { fix: 0, idea: 1, good: 2 };
  return tips.sort((a, b) => order[a.tone] - order[b.tone]);
}
