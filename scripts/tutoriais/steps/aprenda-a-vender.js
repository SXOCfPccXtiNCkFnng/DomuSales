await h.go('/painel/comece');
const slide = async (k, t, s, list, ms) => {
  await h.title(k, t, s, ms, list);
};
await slide('Aula completa', 'Aprenda a vender do zero', 'O que vender, onde divulgar, como postar e a rotina de cada dia', null, 4200);
await slide(
  '1 · O que vender',
  'Escolha um assunto',
  'Loja de um assunto só vende mais que loja de tudo',
  ['Casa e cozinha, beleza, moda, pets, academia, maternidade...', 'Prefira um assunto que você usa ou entende', 'Fica mais fácil falar dos produtos com verdade'],
  7000,
);
await slide(
  '1 · O que vender',
  'Como saber se o produto é bom',
  null,
  [
    'Muitas vendas e nota 4,5 ou mais na loja parceira',
    'Preço entre R$ 20 e R$ 150 vende mais por impulso',
    'Olhe o ganho por venda, não só a porcentagem',
    'Produto que resolve um problema é o mais fácil de divulgar',
  ],
  8000,
);
await slide(
  '1 · O que vender',
  'Comece com 12 a 30 produtos',
  null,
  ['Menos que isso a loja parece vazia', 'Toda semana troque os que ninguém clica', 'Tem produto em mãos? Coloque também: vira "Pronta entrega"'],
  7000,
);
await slide(
  '2 · Onde divulgar',
  'Comece por uma ou duas redes',
  'Melhor fazer bem em uma do que pouco em cinco',
  ['Instagram: link na bio, stories e reels', 'TikTok: vídeos de achadinho alcançam gente nova', 'WhatsApp: status e um grupo de achadinhos'],
  7500,
);
await slide(
  '2 · Onde divulgar',
  'Outras opções que funcionam',
  null,
  [
    'Pinterest: casa, moda, beleza e festa. Cada foto leva gente por anos',
    'YouTube Shorts e Kwai: o mesmo vídeo do TikTok',
    'Use conta comercial para ver os números das postagens',
  ],
  7500,
);
await slide(
  '3 · Como divulgar',
  'O que postar',
  null,
  ['"Achadinho do dia": um produto, o preço e por que vale a pena', 'Listas: "5 achados até R$ 50"', 'O produto funcionando em 10 segundos', 'Promoção com data: "baixou hoje"'],
  8000,
);
await slide(
  '3 · Como divulgar',
  'Como escrever',
  null,
  ['Comece pelo benefício: "acaba com a bagunça da pia"', 'Sempre diga o preço', 'Termine com um pedido: "link na bio"', 'Seja verdadeiro: não diga que usa se não usou'],
  8000,
);
await slide(
  '3 · Como divulgar',
  'Com que frequência',
  null,
  ['Status e stories: todo dia, de 3 a 5 produtos', 'Reels e TikTok: de 3 a 5 vídeos por semana', 'Grupo: de 1 a 3 posts por dia, no mesmo horário'],
  7000,
);
await slide(
  '4 · Rotina',
  '30 minutos por dia',
  null,
  ['10 min: escolher de 3 a 5 produtos', '10 min: postar no status, stories e no grupo', '10 min: responder quem perguntou'],
  7000,
);
await slide(
  '4 · Rotina',
  'Uma vez por semana',
  null,
  ['Ver no painel o que teve mais cliques', 'Trocar os produtos parados por novos', 'Gravar os vídeos da semana de uma vez'],
  6500,
);
await slide(
  '5 · Regras',
  'O que não fazer',
  null,
  ['Mandar mensagem para quem não pediu', 'Prometer o que o produto não faz', 'Usar a marca da loja parceira como se fosse sua', 'Comprar seguidores'],
  7500,
);
await slide(
  '5 · Regras',
  'O que fazer',
  null,
  ['Avisar que ganha comissão: #publi ou "link de afiliado"', 'Conferir o preço antes de postar', 'Ter paciência: as primeiras vendas levam algumas semanas'],
  7500,
);
await slide('Agora é com você', 'Comece hoje', 'Siga o passo a passo em "Seu caminho" e os tutoriais da plataforma', null, 4500);
await h.untitle();
await h.wait(1200);
return await h.done();
