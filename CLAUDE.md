# Domu Sales: contexto do projeto

Produto da Domu Tech, em `sales.domutech.digital` (mesmo padrão de `painel.domutech.digital` e
`pulse.domutech.digital`). Loja de vitrine para **afiliados** e pequenos vendedores: a pessoa cola
links de afiliado, a Domu Sales monta e hospeda a loja, mostra cliques e vendas de todos os canais
num painel só, dá **Dicas da IA** semanais e tem **atendente de IA no WhatsApp**. Inspiração de
mercado: seellfy.com (construtor de loja de afiliado).

## Decisões já tomadas

- **Projeto separado do PainelDomu** (repo, Supabase e marca próprios). O PainelDomu continua sendo
  a ferramenta de disparo e atendimento no WhatsApp. **Não copiar o motor de WhatsApp para cá:** o
  atendente e os disparos do Domu Sales vão chamar o PainelDomu por uma API interna
  (`DOMU_PANEL_URL` / `DOMU_PANEL_API_KEY` no `.env.example`).
- **WhatsApp (dez/2026, decisão do Alan):** a pessoa conecta **pelo Domu Sales**, na janela oficial da
  Meta (Embedded Signup com **coexistência**: lê um QR code com o WhatsApp Business e o número segue no
  celular). Não é QR de WhatsApp Web. O PainelDomu guarda o token, recebe as mensagens e roda a IA.
- Nome em inglês, fácil de pronunciar: "Sales" (venceu "Seller").
- Começar validando com afiliados; venda presencial entra no mesmo painel (plano Pro).
- **Posicionamento (decisão do Alan, dez/2026):** não falar "loja de afiliado" para o cliente. A
  Domu Sales é uma **loja online "sem precisar ter produto"** (frase principal da página, escolhida pelo Alan; os produtos próprios também entram): produtos das lojas parceiras (Shopee, ML etc.,
  sem estoque, ganha comissão) e os **produtos que a pessoa tem em mãos** (canal `ESTOQUE_PROPRIO`,
  `isOwn()` em demo.ts). Por enquanto o pedido dos produtos próprios vai pelo **WhatsApp da loja**
  (`store.whatsapp`, link wa.me); pagamento online (Pix/cartão) ainda não foi decidido.
- **Programas de afiliados:** todos ficam numa lista única em `src/lib/channels.ts` (20 programas:
  marketplaces, redes, produtos digitais e venda direta, mais PRESENCIAL e OUTRO). Todos
  funcionam colando o link (`detectChannel` reconhece o programa pelo domínio). Programa novo = uma
  linha nesse arquivo. A página inicial mostra só os 7 mais conhecidos (`featured`: Shopee, Mercado
  Livre, Amazon, Magalu, Shein, TikTok Shop e Hotmart), decisão do Alan; os outros seguem funcionando. A coluna `channel` no banco não tem CHECK, de propósito.
- `sync: 'api'` em channels.ts é só uma expectativa, **ainda não confirmada** programa a programa.
  Fatos já levantados: a Shopee Affiliate Open API (GraphQL) leva cerca de 5 a 15 dias para aprovar;
  o Mercado Livre não tem API pública de afiliados (dados do produto vêm da API pública do ML, e o
  link é colado); a API de produtos da Amazon exige 10 vendas nos últimos 30 dias; a Hotmart tem
  API de desenvolvedores.
- **Planos (11/dez/2026, depois da pesquisa de mercado em `reports/Pesquisa de mercado Domu Sales.md`, pedido do Alan para não perder dinheiro):** tudo em `src/lib/plans.ts`. **Inicial R$ 39,90** (2 lojas, 30 produtos, sem vídeos nem WhatsApp), **Essencial R$ 69,90** (5 lojas, 150 produtos somando todas, 5 créditos de vídeo com IA/mês) e **Pro R$ 129,90** (lojas e produtos sem limite, `stores: Infinity`, mostrado por `storesLimit`/`storesLabel`; atendente de IA, disparos 1000/mês, 12 créditos de vídeo). Anual = 10 meses (R$ 399 / 699 / 1.299). Vídeo de até 10 s gasta 1 crédito, o de 15 s gasta 2 (`videoCredits`; o vídeo é o maior custo da Domu, uns R$ 4 a 8 cada). Disparos: a Meta cobra no cartão do WhatsApp Business do cliente, não da Domu. Dicas da IA, Loja no Google, venda presencial e Em alta valem para todos. `MAX_PRODUCTS` por loja passou a 200.

## Estado atual (dezembro de 2026)

- Telas prontas com **dados de exemplo** (`src/lib/demo.ts`): página inicial, `/entrar` e `/cadastro`
  (de demonstração), `/painel` (lojas, produtos, programas, vendas, dicas, atendente, configurações),
  loja pública `/<slug>` (exemplo: `/achadinhos-da-ana`) e o redirecionamento `/r/<id>`.
- Logos oficiais dos 20 programas em `public/logos` (campo `logo` em channels.ts; nos ícones
  pequenos e quadrados vale o `badge`, `*-cor.png`, no formato do ícone do app: Shopee, Magalu,
  TikTok sobre preto e Hotmart com chama branca no laranja). Fotos dos produtos
  de exemplo em `public/produtos`: fotos livres (Wikimedia Commons/Unsplash, créditos no rodapé), só
  para a demonstração.
- Login e cadastro próprios (sem Supabase Auth), em `src/lib/auth`: senha com scrypt, sessão no
  banco (tabela `sessions`, só o hash do token) e cookie httpOnly `ds_sessao` de 30 dias; senha
  com 8+ caracteres, letra e número; 5 erros bloqueiam a conta por 15 min; `middleware.ts`
  protege `/painel`. Sem as variáveis do Supabase no `.env`, tudo roda em **modo demonstração**
  (qualquer cadastro/login entra no painel de exemplo). Recuperar senha: `/esqueci-senha` e
  `/redefinir-senha?token=` (`lib/auth/reset-actions.ts`, tabela `password_resets` da 0009: só o
  hash, 1 hora, uso único, 3 pedidos por hora; ao trocar, fecha todas as sessões e destrava a conta).
  Ainda falta confirmação de e-mail. Termos (`/termos`) e privacidade (`/privacidade`) revisados em
  dez/2026 (contato `contato@domutech.digital`, `LEGAL_CONTACT`), ainda para um advogado revisar;
  falta o CNPJ. Registros de acesso (Marco Civil, art. 15): tabela `access_logs` (0013, sem chave estrangeira para sobreviver à exclusão da conta), `lib/audit/log.ts` grava cadastro, entrada, senha errada, saída, senha nova/trocada, e-mail trocado e conta excluída com IP e navegador; o cron apaga o que passa de 190 dias.
- E-mails pelo Resend, mesma conta e chave do PainelDomu (`RESEND_API_KEY`, domínio `domutech.digital` verificado). Alternativa: SMTP sem pacote (`lib/email/smtp.ts`, porta 465, `SMTP_*`; se preenchido, tem prioridade). Sem nenhum, só registra no log:
  boas-vindas no cadastro (`accounts.welcome_sent_at`), link de senha nova e aviso de senha trocada.
  Modelos em `lib/email/templates.ts` (tabelas com estilo inline, topo preto com o logo, destaque em
  Georgia itálico azul, versão em texto). Remetente `EMAIL_FROM` (`naoresponda@domutech.digital`, mesmo do PainelDomu), resposta `EMAIL_REPLY_TO` (`contato@`).
- Plano: depois do cadastro a pessoa escolhe o plano em `/escolher-plano` (`accounts.plan_chosen_at`,
  0008). Cobrança pelo **Asaas** (dez/2026, ver "Assinatura" abaixo).
- Assinatura (Asaas, dez/2026): ligada só com `ASAAS_API_KEY` (`ASAAS_ENV` sandbox|production,
  `ASAAS_WEBHOOK_TOKEN`); sem a chave tudo segue como antes (plano sem pagar). Código em `lib/billing`
  (`asaas.ts` API, `access.ts` quem pode usar o painel, `actions.ts` checkout/cancelar, `plan-change.ts`
  só no servidor). Escolher o plano leva a `/assinatura` (CPF/CNPJ, Pix com QR na tela ou cartão na
  página do Asaas, confere sozinho a cada 5 s). Webhook em `/api/asaas/webhook` (token, sem repetir
  evento: `billing_events`). Atrasado: 5 dias de tolerância com aviso, depois o painel vai para
  `/assinatura` (a loja pública continua no ar). Cancelado: usa até o fim do mês pago. Admin e conta
  com `billing_exempt` (botão "Isentar" em `/interno/contas`) não pagam. Sem teste grátis e sem
  cobrança proporcional na troca de plano (a nova cobrança já vem com o valor novo). **Anual** (dez/2026): escolha Mensal/Anual na tela de pagamento (`cycle` no Asaas, coluna `subscriptions.cycle` da 0020; `markPaid` libera 12 meses); cupom de desconto só no mensal; troca de plano no anual só pelo suporte. **Garantia de 7 dias** (`GUARANTEE_DAYS`): cancelar até 7 dias depois do 1º pagamento devolve o valor pelo Asaas (`refundPayment`) e encerra o acesso na hora, uma vez por conta (`subscriptions.refunded_at`); Configurações avisa antes de cancelar (`guaranteeInfoAction`).
  Cupons (`/interno/cupons`, tabela `coupons` na 0010, `lib/billing/coupons.ts`): % ou R$, só no 1º mês,
  N meses ou para sempre, por plano, limite de usos e validade. O desconto vai no valor da assinatura
  no Asaas e volta ao preço cheio quando acabam os meses (`consumeCouponMonth` em `markPaid`). Mínimo
  de R$ 5 por cobrança (Asaas). Cupom **Meses grátis** (`FREE`, 10/dez/2026, pedido do Alan; migração 0018): na tela de pagamento esconde CPF e forma de pagamento e mostra "Ativar N meses grátis" (`redeemFreeCouponAction`, sem Asaas); a assinatura fica em status `FREE` com `paid_until` = fim do período (NULL = para sempre); aviso no painel nos últimos 7 dias; "Deixar a assinatura pronta" cria a assinatura no Asaas com a 1ª cobrança vencendo no fim dos meses grátis; acabou sem assinar, o painel vai para `/assinatura` com o preço cheio. Um cupom grátis por conta. "Isentar" continua para liberar sem prazo nem cupom. Link `/cadastro?cupom=CODIGO`
  guarda o cupom no cookie `ds_cupom` (middleware) e a tela de pagamento já abre com ele.
- Shopee (completa, falta testar com chaves reais): a pessoa cola App ID e Secret em Programas
  (cifrados com `CREDENTIALS_KEY`). `lib/shopee/affiliate.ts` fala com a API GraphQL (ofertas com
  busca e ordem, oferta por item, link curto de afiliado, relatório de conversões). "Em alta" em
  Produtos busca e ordena (cache de 30 min, tag `shopee-offers`). `lib/shopee/sync.ts` grava vendas
  (pendente/concluída; cancelada sai) e atualiza preço dos produtos com `external_id` `shop:item`,
  sem mexer no nome. Roda ao conectar (90 dias), no botão "Atualizar vendas agora" e a cada 6 horas
  (`vercel.json` + `/api/cron/sincronizar`, protegido por `CRON_SECRET`). Os nomes dos campos da
  API vieram da documentação da comunidade: **conferir na primeira conexão de verdade**.
- Link colado (`lib/links/actions.ts`, `resolveLinkAction`): ao colar na criação da loja, preenche
  nome, preço e foto sozinho. Shopee pela API (com a conta conectada); Mercado Livre pela API do ML
  com token de app (`ML_CLIENT_ID`/`ML_CLIENT_SECRET`, `lib/links/mercadolivre.ts`; a API pública
  passou a exigir token); sem o app do ML, abre o link e lê a página (`readMlPage`): o meli.la do afiliado abre a página social com o produto, e o og:title traz "Nome - R$ 62,99" e o og:image a foto (testado com 9 links reais em 10/dez/2026); os outros lendo a página (`fetch-page.ts` com proteção contra endereço
  interno, `metadata.ts` lê JSON-LD e OpenGraph). Amazon tem leitura própria (`links/amazon.ts`: título, preço do bloco corePrice e foto; segue `link.amazon`/`amzn.to`; com captcha, o nome sai do endereço do produto). Magalu, Shein, AliExpress e TikTok
  bloqueiam robôs: o bloqueio é detectado e a pessoa digita à mão.
- Mercado Livre (dez/2026, teste do Alan confirmou que o link montado conta clique): em Programas a pessoa cola UM
  link gerado no ML (meli.la, seguido só dentro dos domínios do ML); `saveMlLinkAction` tira `matt_word`
  (etiqueta) e `matt_tool` (número fixo da conta), guarda `etiqueta:número` em `affiliate_tag` e reescreve os
  produtos do ML; ao salvar a loja, `withMlTag` (`lib/links/ml-tag.ts`) põe a etiqueta nos links do ML sem ela
  (`/social/` e meli.la ficam como estão).
- Loja do vendedor no Mercado Livre (dez/2026, pedido do Alan): em Produtos, filtro "Todos · Cadastrados por mim · Minha loja no ML" (aviso nas duas telas para não confundir com a conta de afiliado em Programas) (`?origem=ml`). "Conectar Mercado Livre" abre o login oficial do ML (OAuth com PKCE, `/api/mercadolivre/conectar` e `/retorno`, `lib/mercadolivre/seller.ts`; tokens cifrados em `seller_connections`, renovados sozinhos). `lib/mercadolivre/sync.ts` traz anúncios ativos e pausados para `seller_listings` (não contam no limite do plano), atualiza preço e foto dos que já estão numa loja e grava pedidos pagos em `sales` (canal `ML_LOJA`, venda própria: valor inteiro, sem comissão; cancelado sai). Roda ao conectar (90 dias), no botão "Atualizar agora" e no cron. "Colocar na loja" (`addListingToStoreAction`) cria o produto `ML_LOJA` com o link do anúncio, sem etiqueta de afiliado. O canal aparece para o cliente só como "Mercado Livre". Depende do app do ML (DevCenter estava bloqueado) com a URI de retorno; migração 0014. **Nomes dos campos da API vêm da documentação: conferir na primeira conexão de verdade.** Código comum às lojas de vendedor em `lib/seller` (`providers.ts` com ML e Shopee, `queries.ts` `getSellerState`, `actions.ts` sincronizar/desconectar/colocar na loja) e `components/painel/SellerPanel.tsx`.
- Loja do vendedor na Shopee (10/dez/2026, pedido do Alan, mesma ideia do ML): filtro "Minha loja na Shopee" (`?origem=shopee`), Shopee Open Platform v2 (app da Domu como ISV, perfil recusado em 11/dez: a Shopee exige conta de teste com dados reais e todos os recursos (Pro), menu com as integrações ativas, vídeo no YouTube não listado no Remarks e dizer que é a primeira integração de API de loja; ISV leva 10 dias úteis). Integrações ativas aparecem em Configurações → Conexões (`lib/account/integrations.ts`); sem o app, o cartão da loja de vendedor mostra "Em desenvolvimento". `lib/shopee/seller.ts` (assinatura HMAC, `/api/shopee/conectar` e `/retorno` com estado no endereço de retorno e num cookie; token de 4 h renovado sozinho) e `lib/shopee/seller-sync.ts` (anúncios NORMAL e UNLIST, menor preço das variações, pedidos pagos em janelas de 15 dias; canal `SHOPEE_LOJA`, venda própria). Ligada só com `SHOPEE_PARTNER_ID`/`SHOPEE_PARTNER_KEY` (e `SHOPEE_PARTNER_HOST` opcional); conta principal com várias lojas ainda não (uma loja por vez). Migração 0015 (ganho da `SHOPEE_LOJA` no `painel_history`). **Conferir os nomes dos campos e o endereço da API do Brasil na primeira conexão.**
- ID de afiliado em Programas: a Amazon tem o campo (tag `sualoja-20`, `lib/links/amazon-tag.ts`); ao salvar a loja, links da Amazon sem `tag=` ganham a tag da pessoa (`amzn.to` e `link.amazon` ficam como estão). Na Shopee não precisa: a API já gera o link com a conta conectada.
- **Decisão do Alan (dez/2026): nada manual e nada na conta dele.** A comissão é sempre do cliente, pela API Shopee **dele** (a Open API é liberada a pedido, no suporte da Shopee, uns 5 dias úteis; o Alan pediu a dele em 9/dez). Enquanto o cliente não conecta: a chave da Domu (`SHOPEE_AFFILIATE_APP_ID`/`SECRET`, `platformShopeeCreds` em `shopee/creds.ts`) é usada **só para ler** nome, preço, foto e "Em alta", e os produtos ficam com link comum; **nunca** gera link com a chave da Domu. Ao conectar (e a cada sincronização), `shopee/relink.ts` troca os links comuns `shopee.com.br` pelos links de afiliado dele.
- Guias "Como conectar" por programa: `lib/guides.ts` (dados) e `/guias/<programa>` (página, botão "Baixar em PDF" pela impressão do navegador). Link no cartão em Programas e em Produtos. Shopee, Amazon e Mercado Livre (dez/2026); a loja com produto da Amazon mostra no rodapé o aviso exigido pela Amazon; `guias` está reservado em rules.ts. Na tela, os campos usam os nomes da Shopee: AppID e Senha (Secret).
- Shopee sem a API (10/dez/2026, pedido do Alan antes de o teste do Sub_id `domuteste` confirmar): em Programas → Shopee a pessoa cola um link gerado no portal de afiliados (ou o ID an_...); `saveShopeeLinkAction` tira o ID (`lib/links/shopee-tag.ts`, guardado em `affiliate_tag`) e os links comuns da Shopee ganham `utm_source`/`mmp_pid=an_<ID>` ao salvar a loja e no Em alta. Com a API conectada, `relink.ts` troca pelos links curtos oficiais.
- Aba "Produtos para afiliar" (dez/2026, pedido do Alan): lista completa da Shopee (`productOfferV2` com listType 0, igual ao "Todos" do portal), 30 por página com paginação numerada (`?aba=afiliar&pagina=N`), buscada só quando a aba abre (`getCatalogProducts`, cache 30 min); o Em alta segue com a lista curta de melhor desempenho (listType 2). `fetchOfferPage` pede `pageInfo.hasNextPage` e, se a Shopee recusar, refaz sem ele. **Conferir com as chaves reais se listType 0 traz a lista.**
- Em alta (Produtos), dez/2026: "Ver mais produtos" (`moreOffersAction`, 30 por página, até 50 páginas); ordem e filtros na tela sobre tudo o que carregou (mais vendidos, maior comissão, maior ganho por venda, preço, desconto; faixa de preço; comissão mínima), porque sem palavra a Shopee manda a lista em destaque fora de ordem; clicar no produto abre `ProductDetail` (foto, preço, ganho por venda, link para o anúncio; a API de afiliados não manda descrição nem outras fotos).
- Em alta (Produtos): sempre aparece, mesmo sem a API do cliente (chave da Domu, só leitura), com busca, ordem e atalhos "Para a sua loja" (`lib/painel/suggest.ts`: produtos mais clicados, categorias dele e nicho da loja; produto próprio não entra). "Colocar na loja" leva o produto para a loja; sem a conta conectada vai com link comum e troca sozinho ao conectar.
- Salvar em Meus produtos (10/dez/2026, pedido do Alan): nos cartões do Em alta e do Produtos para afiliar (e no detalhe), o botão principal é "Salvar em Meus produtos" (`saveProductAction` em store/actions.ts: grava o produto na conta sem loja, com o ID de afiliado, sem duplicar pelo `external_id` ou link, conta no limite do plano; **sem `revalidatePath` nem `router.refresh`**: recarregar trocava a lista do Em alta, então a tela põe o salvo na lista sozinha); "Colocar direto na loja" / "Criar loja só com este" ficou como link menor. Salvos fora das lojas aparecem em Meus produtos com aviso, botão para colocar na loja e lixeira (`deleteSavedProductAction`). Na criação e edição da loja, aba "Meus produtos" (`getSavedProducts`) para escolher; `?salvos=1` já põe todos, `?salvos=<id>` só aquele. Criar e editar reaproveitam o mesmo id do produto salvo. Produto colado agora aceita a foto do anúncio (https), antes só aceitava foto enviada.
- Barra lateral do painel encolhe para só os ícones (botão ao lado do logo ou Ctrl+B). Encolhida,
  abre por cima do conteúdo ao passar o mouse ou com o Tab do teclado (só CSS, grupo `side`). A escolha fica no cookie `ds_barra` (`lib/painel-ui.ts`), lido no
  `painel/layout.tsx` para a página já abrir do jeito certo.
- Painel (dez/2026): ocupa a largura toda (sem `max-w`), fundo `#F3F4F7` e blocos `.panel`
  (branco, sem borda; pedido do Alan: "menos borda"). Números da demonstração em
  `src/lib/metrics.ts` (180 dias por canal, semente fixa); gráfico interativo em
  `components/painel/TrendChart.tsx` (SVG próprio, sem biblioteca). A tela Programas mostra só os
  7 programas em destaque, com logo e cor de cada um (`ChannelIcon` em brand.tsx).
- Criação de loja em `/painel/lojas/nova` (4 passos com prévia ao vivo). Conta sem nenhum programa ligado (sem ID de afiliado nem API conectada) vê antes um aviso "Conecte a Shopee ou o Mercado Livre antes" com "Conectar programas" e "Seguir mesmo assim" (`?seguir=1`, mantém `link` e `salvos`; pedido do Alan, 11/dez/2026). Regras em
  `src/lib/store/rules.ts` (endereço de 3 a 40 caracteres, lista de endereços reservados, WhatsApp
  obrigatório quando há produto próprio, até 100 produtos por loja); salvar em `src/lib/store/actions.ts`.
  A loja pública `/<slug>` e o `/r/<id>` leem do banco quando ele está ligado (`lib/store/queries.ts`).
  Na demonstração, a loja criada fica só no navegador (localStorage) e o catálogo "Em alta" é de
  exemplo (no modo real só entram link colado e produto próprio, até a API da Shopee).
  Passos: nome e endereço, produtos, **visual e textos** (`StoreLookStep.tsx`), pedidos e publicar.
  Os produtos vêm antes do visual de propósito: a IA usa o nome e os produtos para criar a imagem
  e os textos. A página da loja fica em `components/store/StoreView.tsx`, que também serve a prévia
  "Ver loja inteira": topo com imagem de fundo, frase do topo, destaques (até 3) e "Sobre a loja".
  A pessoa escolhe o **estilo do topo** (Clássico, Centralizado, Dividido) e a **fonte dos títulos**
  (Padrão, Geométrica, Amigável, Marcante, Elegante, Clássica, Delicada; nenhuma é a fonte do site da Domu e o título não usa a palavra em itálico, decisão do Alan dez/2026), listas em `lib/store/look.ts` e fontes em
  `components/store/fonts.ts` (classes `.store-head`/`.store-accent` no globals.css). O rodapé da loja
  tem marca, links da loja, "Como comprar" e o aviso de comissão.
  Filtros da vitrine em `lib/store/filters.ts`: com 2+ categorias, filtra por categoria; loja de um
  nicho só, por faixa de preço; produto próprio junto com parceiro, "Pronta entrega". Cada produto
  tem categoria opcional na criação, com sugestões do nicho (`subcats` em themes.ts).
- Editar loja em `/painel/lojas/<slug>/editar` (mesma tela da criação, `StoreWizard` com `initial`;
  `updateStoreAction` mantém o id dos produtos que ficam, para não perder cliques e vendas). Na edição, todo passo tem "Salvar" (grava na hora, mantém no ar ou rascunho como estava), e Minhas lojas tem o atalho "Produtos" (`?passo=produtos`), pedido do Alan para mexer só nos produtos sem passar pelos 4 passos. O salvar usa estado próprio (não `useTransition`, que esperava o painel recarregar e deixava o botão preso em "Salvando…"), libera em 90 s no pior caso, e grava os produtos todos de uma vez. Na
  demonstração edita a loja de teste do localStorage. Produto colado ou próprio aceita foto (toque na
  miniatura; `lib/store/image-client.ts` reduz no navegador e envia).
- Google sem configurar nada (`src/lib/seo.ts`): cada produto tem página própria
  `/<loja>/p/<id>-<nome>` (redireciona se o nome mudar); título, descrição e canônico automáticos;
  dados estruturados schema.org (OnlineStore, ItemList, Product com preço, BreadcrumbList);
  imagem de compartilhamento gerada por loja (`[loja]/opengraph-image.tsx`); `sitemap.xml` com lojas
  e produtos no ar; `robots.txt` fecha painel, login e `/r/` (que também manda noindex). A loja de
  exemplo fica fora do Google (`noindex`). A criação mostra como a loja aparece no Google e no WhatsApp.
- IA da criação de loja (`src/lib/ai/store-ai.ts` e `src/lib/store/ai-actions.ts`): Gemini com
  `GEMINI_API_KEY` (modelos opcionais em `GEMINI_TEXT_MODEL` e `GEMINI_IMAGE_MODEL`; texto sem modelo definido tenta gemini-3.5-flash, gemini-flash-latest e gemini-2.5-flash, que saiu do ar em out/2026, e grava o erro no log como `[gemini]`). Sem IA, o modelo pronto tira o assunto do que a pessoa escreveu (`subjectOf`) e escreve em volta dele, sem repetir a frase. **Sem a chave**,
  os textos saem de modelos prontos por tema e a imagem é uma foto da biblioteca `public/fundos`
  (fotos livres CC0, créditos em `lib/store/themes.ts`, aparecem no rodapé da loja); o tema sai do
  nome e dos produtos (`detectThemes`). "Enviar foto" reduz a foto no navegador (1920 px, WebP) e
  guarda no Storage, bucket público `lojas` (pasta da conta); só com o banco ligado. Na demonstração
  a foto vira data URL e fica no localStorage. Limites diários por conta guardados na memória
  (30 textos, 12 imagens, 30 envios), provisórios até existir uma tabela de uso.
- Configurações (`/painel/configuracoes`, `components/painel/SettingsView.tsx`): perfil (nome e
  WhatsApp de contato da pessoa, para os avisos), trocar e-mail (pede a senha), trocar senha (fecha
  os outros aparelhos), aparelhos conectados, plano com uso (lojas e produtos), avisos (liga/desliga,
  salva na hora, coluna `accounts.preferences`), conexões, baixar meus dados (JSON, LGPD) e excluir
  conta (senha + palavra EXCLUIR; apaga também a pasta no Storage). Regras em `lib/account/rules.ts`,
  ações em `lib/account/actions.ts`, leitura em `lib/account/queries.ts`. Na demonstração confere
  tudo e avisa que nada foi gravado. Planos num lugar só: `src/lib/plans.ts` (página inicial e
  configurações usam o mesmo). Com o Asaas ligado, mostra a assinatura (situação, pago até, pagar, cancelar) e troca de plano muda o valor da assinatura.
- Modo real do painel (dez/2026): cada página do painel é de servidor e busca em
  `lib/painel/queries.ts` (sem banco ou sem conta, devolve a demonstração) e passa para a tela
  'use client'. Ações em `lib/painel/actions.ts`: lançar e apagar venda manual (presencial ou pedido
  no WhatsApp; só apaga venda sem `external_id`), ligar programa e salvar a tag de afiliado
  (`affiliate_accounts`), tirar a loja do ar ou colocar de volta e excluir loja (digitando o endereço).
  Histórico vai serializado (`SerialDay`, `serialize`/`hydrate`/`fillDays` em metrics.ts); as somas
  são funções SQL (`painel_history`, `product_stats`, `store_stats`). Conta real sem loja vê o
  `Onboarding`. Na tela Produtos, colar link leva para criar loja ou para editar a loja certa
  (`?passo=produtos&link=`).
- Cliques e visitas: `/r/<id>?l=<loja>&o=vitrine|produto|destaque` grava o clique depois da
  resposta (`after()`, RPC `register_click`), ignorando robôs e pré-carregamento (`lib/track.ts`).
  Visita da loja: `VisitBeacon` (uma vez por sessão) chama `/api/visita` (RPC `count_store_visit`,
  tabela `store_visits`).
- Pedido dos produtos próprios: carrinho no navegador (`components/store/cart.ts`, localStorage
  `ds_pedido_<loja>`) e `OrderCart.tsx` (botão "Adicionar ao pedido" e barra que manda a lista com o
  total pelo WhatsApp da loja).
- Vitrine da loja (10/dez/2026, refeita pela **estrutura** dos modelos de e-commerce que o Alan mandou no Figma; cores e textos são os da loja): faixa de avisos na cor da loja; topo fixo transparente (vira vidro fosco ao rolar, `StickyBar.tsx`, pedido do Alan) com busca à esquerda, nome da loja no centro e WhatsApp à direita, faixa de categorias embaixo com "Ofertas" em destaque (no celular, menu com as categorias e busca numa linha só); banner dentro da largura (`WRAP`), com os 3 estilos e a vitrine de 3 produtos (`ShowcaseHero`) quando não há foto enviada; faixa de vantagens (`Benefits`, só fatos: compra na loja oficial, pronta entrega, WhatsApp, nº de ofertas); "Navegue pelas categorias" em círculos; fileiras que deslizam (`Carousel.tsx`, 4 por vez, setas e pontos) "Os mais clicados" (cliques de 7 dias; sem cliques, "Destaques da loja") e "Em oferta"; banners (produto destaque e 2 categorias); "Sobre a loja" com produtos ao lado; "Todos os produtos" com filtros e ordem na lateral (no celular "Filtrar"/"Ordenar") e 24 por página (`?pagina=`); rodapé em 4 colunas com "Você compra na" e os logos dos programas. Sem avaliações nem depoimentos (não inventar). Cartão de produto com botão "Comprar" (parceira, `/r/` **em nova guia**, pedido do Alan: o cliente não sai da loja) ou "Adicionar ao pedido" (próprio, abre a página do produto). Página do produto (`ProductPage.tsx`): caminho, foto grande e quadro de compra, vantagens, descrição ao lado de "Detalhes do produto", "Você também pode gostar", barra fixa no celular (`StickyOffer`).
- Vídeos com IA (10/dez/2026, pedido do Alan; Essencial e Pro em créditos desde 11/dez): `/painel/videos` (`VideoStudio.tsx`). A pessoa escolhe o produto, manda uma foto dela (reduzida no navegador, **não fica guardada**, com confirmação de que é ela ou tem autorização e tem 18+), escolhe o tipo (falando para a câmera, abrindo a encomenda, mostrando o uso) e a duração (8, 10 ou 15 s), e a IA escreve o roteiro e a legenda (`writeVideoScriptAction`, modelos prontos sem chave). `/api/videos/gerar` confere plano, assinatura, créditos do mês (`aiVideos` em plans.ts; 15 s gasta 2) e um vídeo por vez, e cria em segundo plano (`after`) com o **Gemini Omni Flash** (`gemini-omni-1.2-flash`, API Interactions, fotos da pessoa e do produto como referência, 9:16, 720p, com fala; o Veo 3.1 de prévia foi desligado em out/2026). Vídeo no bucket privado `videos` (link assinado de 1 h), tabela `ai_videos` (migração 0016). A tela se atualiza sozinha enquanto cria; baixar, copiar legenda e aviso para marcar como conteúdo de IA no TikTok e no Instagram. Postar direto pela API do TikTok/Instagram ainda não. Tipos: falando para a câmera, abrindo a encomenda, mostrando o uso e "Do meu jeito" (a pessoa descreve a cena). Lugar (`VIDEO_SCENES`) e "Detalhes da cena" (`direction`) vão no pedido; o pedido sempre manda o produto ficar na mão sem sumir (no 1º teste do Alan o celular sumiu da mão). "Refazer com ajustes" no cartão traz tudo de volta ao formulário (a foto precisa ir de novo; lugar e detalhes vêm da 0017, que é opcional). A IA não edita o vídeo pronto: refazer cria outro e conta no mês. Aviso de autorização fica vermelho se a pessoa esquecer. As fotos aceitam "Colar print" (área de transferência ou Ctrl+V no quadro). Esperas mostram andamento com `BusyStatus` (`components/painel/BusyStatus.tsx`: barra pelo tempo esperado e frases por etapa), também na IA dos textos e no salvar da loja. **Fala em português não confirmada pela documentação: testar no primeiro vídeo de verdade.**
- Comece a vender (11/dez/2026, pedido do Alan): `/painel/comece` (`StartSelling.tsx`, conteúdo em `lib/learn/content.ts`), item logo abaixo de Painel. Abas (`?aba=`): **Seu caminho** (7 passos, o 1º é conectar os programas, antes de montar a loja, pedido do Alan; programa conectado, loja no ar, 12 produtos, 1º clique e 1ª venda marcam sozinhos pelos números da conta; bio e grupo a pessoa marca em "Já fiz", guardado no navegador), **Aprenda a vender** (aula completa em vídeo sem som e 6 aulas escritas: o que vender, onde divulgar, como divulgar, rotina de 30 min, regras e "Se você já vende pessoalmente"; sem promessa de ganho), **Como usar a plataforma** (13 vídeos sem som em `public/tutoriais`, separados em todos os planos, "Para quem vende pessoalmente" (produto seu, venda presencial e conectar a loja do vendedor no ML/Shopee, este sem vídeo e marcado "Em breve" enquanto `mlSellerConfigured`/`shopeeSellerConfigured` forem falsos; com o app liberado, o link vai para `?origem=ml|shopee`) e Pro; no Essencial os do Pro aparecem com "Conhecer o Pro") e **Cursos gratuitos** (só oficiais e gratuitos: Sebrae, Hotmart Academy, páginas do Mercado Livre e da Shopee; links conferidos em 11/dez). Vídeos gravados no modo demonstração com os roteiros de `scripts/tutoriais` (README explica como refazer quando a tela mudar).
- Loja no Google (10/dez/2026, pedido do Alan): `/painel/google` (`GoogleView.tsx`), **separado por loja** (`?loja=<endereço>`), todos os planos. (1) Nota do PageSpeed Insights da página da loja, celular e computador (`lib/google/pagespeed.ts`, `PAGESPEED_API_KEY`, `locale=pt_BR`): 4 notas, tempos do teste, visitantes reais só quando o Google tem dados **da própria página** (o `origin_fallback`, que seria o site todo, fica de fora) e "O que o Google apontou". Guardada na `store_pagespeed` (migração 0019; sem ela, na memória), mede sozinha ao abrir se não tem nota ou tem mais de 7 dias, "Medir de novo" no máximo a cada 15 min (rota `/api/google/medir` com `lib/google/measure.ts`; não é server action de propósito: a server action pendente travava a navegação do painel enquanto media). (2) Buscas do Search Console (`lib/google/search-console.ts`, conta de serviço em `GOOGLE_SERVICE_ACCOUNT_JSON` com leitura na propriedade `GSC_SITE_URL`, padrão `sc-domain:domutech.digital`; JWT assinado sem pacote; ou a conta Google do dono com `GOOGLE_OAUTH_CLIENT_ID`/`SECRET`/`REFRESH_TOKEN`, que tem prioridade, porque o Search Console recusou a conta de serviço com "e-mail não foi encontrado" em 10/dez): filtro por regex nas páginas `/<loja>`, 28 dias (até 3 dias atrás) contra os 28 anteriores, buscas, páginas e gráfico por dia; cache de 6 h. (3) Dicas (`lib/google/tips.ts`) com o que a pessoa resolve: produto sem foto, poucos produtos, sem frase do topo/sobre, sem descrição/categoria, nome curto ou comprido, foto do topo pesada com nota baixa, pouca taxa de clique, posição, busca principal; cada uma com botão (`?passo=produtos` ou `?passo=visual` na edição). Demonstração com números de exemplo. **Nomes dos campos da API conferidos pela documentação: testar com as chaves reais.**
- Dicas da IA (`lib/ai/tips.ts`): regras sobre os números reais da conta (Shopee sem conectar, tag da Amazon, sem cliques, produto sem foto, mais clicado, melhor dia, poucos produtos); com `GEMINI_API_KEY` a IA reescreve o texto (cache por conta e dia) e responde perguntas (`tips-actions.ts`, 20 por dia).
- Loja fora do ar mostra `StorePaused` (noindex). "Divulgar" em Minhas lojas abre o `ShareKit`
  (textos prontos para bio, status e legenda). e o QR code da loja (pacote `qrcode`, feito no navegador, botão Baixar).
- Limites do plano (`plans.ts`, travados no servidor por `planLimitError` em store/actions.ts; ver "Planos" acima). Barra lateral mostra o nome do plano que libera cada item (`need` em Sidebar.tsx).
- CONAR (Guia de Influenciadores, mai/2026: link de afiliado é publicidade): textos do Divulgar (`shareTexts`) e post do grupo (`groupPost`) começam com "#publi" quando há produto de parceira; legenda dos vídeos com "#publi" e "Vídeo feito com IA" (`discloseCaption`); a vitrine avisa da comissão logo acima de "Todos os produtos" e o rodapé usa o texto exato da Amazon.
- Banco: `supabase/migrations/0001_init.sql`, `0002_auth.sql`, `0003_store_setup.sql`, `0004_store_page.sql`, `0005_account_settings.sql`, `0006_metrics.sql`, `0007_interno.sql`, `0008_plan_chosen.sql`, `0009_email_sync.sql`, `0010_billing.sql`, `0011_store_fonts.sql` , `0012_product_description.sql`, `0013_access_logs.sql`, `0014_ml_seller.sql`, `0015_shopee_seller.sql` `0016_ai_videos.sql`, `0017_video_scene.sql`, `0018_free_coupon.sql` e `0019_store_pagespeed.sql` e `0020_plans_annual.sql` (plano Inicial no CHECK de `accounts.plan`, `subscriptions.cycle` e `refunded_at`; **precisa rodar antes de vender o Inicial ou o anual**). O Alan rodou
  de 0001 a 0011 (dez/2026); **0012 a 0019 ainda faltam rodar** (a 0016 ele já rodou, porque criou um vídeo) (0012: descrição dos produtos, sem ela a loja lê do jeito antigo; 0013: registros de acesso, sem ela o registro só é pulado; 0014: loja do vendedor no ML; 0015: loja do vendedor na Shopee, depois da 0014; 0016: vídeos com IA). Tudo com RLS negando acesso; só o servidor acessa, com a service role.
- Painel interno `/interno` (como o do PainelDomu, voltado para cá): só abre para quem está logado
  com um e-mail de `PLATFORM_ADMIN_EMAILS` no `.env`; os outros recebem 404 (`lib/interno/guard.ts`).
  Abas: Cupons (desconto na assinatura), Visão geral (contas, lojas, produtos, receita prevista, gráficos de 30 dias, funil de
  ativação), Contas (trocar plano, liberar conta travada, desconectar aparelhos), Lojas (tirar do
  ar), Programas (uso por programa, para escolher a próxima integração) e Saúde do sistema
  (migrações, Storage, variáveis, limpar sessões vencidas). Somas nas funções SQL da 0007
  (`lib/interno/queries.ts`), ações em `lib/interno/actions.ts`. Link "Interno" na barra lateral só
  para admin. Ainda sem verificação em duas etapas (o PainelDomu exige).
- As lojas de exemplo (`/achadinhos-da-ana`, `/beleza-e-cursos`) continuam abrindo com o banco
  ligado, e esses endereços (e `interno`) estão reservados em rules.ts.
- Atendente de IA no WhatsApp (dez/2026), Pro: `/painel/atendente` (`AttendantView`, `WhatsappConnect` abre o
  popup da Meta com `NEXT_PUBLIC_META_APP_ID`/`NEXT_PUBLIC_META_CONFIG_ID`, os mesmos do PainelDomu). O código
  da Meta vai para `connectWhatsappAction` → PainelDomu. Ponte em `lib/painel-domu` (`client.ts` com a chave,
  `actions.ts`, `queries.ts`, `attendant.ts`). No PainelDomu: `/api/internal/sales/whatsapp/connect`,
  `/whatsapp/status` e `/assistant` (chave `DOMU_SALES_API_KEY` = nossa `DOMU_PANEL_API_KEY`), migração
  `20261209_domu_sales_link.sql` (tenant com `external_source='domu_sales'`, segment `loja_online`, sem login e
  sem assinatura de lá), vertical `loja` (`lojaPrompt.ts`, `lojaTools.ts`: buscar_produto, chamar_dono,
  passar_pedido; avisos por e-mail para o dono). A IA lê o catálogo daqui na hora:
  `/api/painel-domu/catalogo?account=` (só lojas no ar; link de parceira com `/r/...&o=whatsapp`).
  Liga e desliga sozinho: o PainelDomu pergunta a `/api/painel-domu/acesso?account=` (`lib/painel-domu/access.ts`:
  plano Pro e `billingAccess` ok) antes de responder, disparar ou criar modelos (`domuSalesGate` lá); sem
  resposta, bloqueia. Disparos (`/painel/disparos`, `DispatchView`, `campaigns-server.ts`, `sendCampaignAction`):
  3 mensagens da loja aprovadas pela Meta (novidade_loja, oferta_loja_imagem, retomar_contato_loja, criadas
  sozinhas ao conectar), "preencher com um produto", agendar, para todos os contatos que conversaram com a loja
  (opt-out fica de fora); limite `whatsappMessages` em plans.ts (Pro 1000/mês, provisório). Em Disparos também fica o "Grupo de achadinhos" (`GroupKit.tsx`, todos os planos): dicas para montar o grupo e post pronto (até 5 produtos, negrito/riscado do WhatsApp, links com `o=grupo`) para copiar ou abrir no WhatsApp; a API da Meta não posta em grupo, quem posta é a pessoa. No PainelDomu:
  `/api/internal/sales/campaigns` e `lib/campaignCreate.ts` (criação de campanha separada da rota).
- No ar em `sales.domutech.digital` (Vercel), repositório no git.

## Próximos passos

1. Do lado do Alan: rodar a 0010; pôr na
   Vercel `RESEND_API_KEY` (a mesma do PainelDomu), `CRON_SECRET`, `CREDENTIALS_KEY`, `PLATFORM_ADMIN_EMAILS`, `ASAAS_*` com o webhook (sandbox primeiro) (e `ML_*`, se
   criar o app do Mercado Livre); testar a Shopee com as chaves de afiliado dele.
2. Testar o modo real tela por tela.
3. Integrações de vendas: **uma de cada vez** (decisão do Alan). Só começar a próxima quando a
   atual estiver funcionando. A ordem vai pelos programas com **mais gente vendendo** no Brasil
   (Shopee e Mercado Livre na frente, os de nicho depois). Antes de definir a ordem final,
   pesquisar o volume de afiliados de cada programa.
4. Atendente: rodar a migração do PainelDomu, pôr as chaves nos dois projetos, liberar
   `sales.domutech.digital` no app da Meta e testar com um número real. Depois: disparos.

**Decisão do Alan (dez/2026): montar a estrutura primeiro.** Integrações e o que depende de conta
externa ficam para depois, na lista abaixo. Não começar nada daqui sem o Alan pedir.

## Anotado para depois

**Integrações (uma de cada vez, ver passo 3)**
- Shopee feita (ver acima); falta só confirmar com chaves reais.
- Mercado Livre: sem API de afiliados, então vendas do ML continuam lançadas à mão.
- Próxima candidata: Hotmart (API de desenvolvedores com vendas). Amazon: API de produtos só depois
  de 10 vendas em 30 dias.
- TikTok Shop (11/dez/2026, conferido pelo Alan no Partner Center): a Affiliate Creator API **não está aberta no
  Brasil** (categoria App Developer > Customer Engagement > Creator collaborations marcada "Not open" para MX/BR;
  a tela mostra "Todos os mercados disponíveis já foram adicionados"). Quando abrir: revisão da categoria (até 7
  dias úteis, pede CNPJ) e depois aprovação dos scopes em Manage API. Até lá, link colado e venda lançada à mão.
- IA de verdade: `GEMINI_API_KEY` (textos e imagem da loja já prontos para usar a chave).
- Confirmação de e-mail (o serviço de e-mail já existe).
- Pagamento online dos produtos próprios (Pix/cartão), ainda não decidido.

**Google (o automático já está feito; isto é o que falta)**
- Feito (9/dez/2026): domínio `domutech.digital` verificado no Search Console (TXT no DNS) e
  `sitemap.xml` enviado e processado. Novas lojas e produtos entram sozinhos pelo sitemap.
- Feito: descrição de cada produto pela IA (`lib/ai/describe.ts`, roda depois de salvar a loja com `after()`, só com `GEMINI_API_KEY`; reescreve se o nome mudar; aparece na página do produto e na descrição do Google).
- Endereço antigo da loja levar para o novo quando a pessoa muda o endereço (tabela de redirecionamento).
- Google Merchant Center: **não dá** para produtos de afiliado (a política proíbe link de afiliado e exige compra na própria página). Só faria sentido para produto próprio depois do pagamento online.
- Domínio próprio da loja (coluna `stores.custom_domain` já existe).

**Estrutura que ainda falta (modo real)**
- Alan confirmar os limites dos planos; CNPJ nos termos; advogado revisar os textos.
- Verificação em duas etapas para o `/interno`.

## Como trabalhar aqui

- Stack: Next.js 15 (App Router), Tailwind 3, lucide-react e Supabase. `npm run dev` roda na
  **porta 3001**, para não conflitar com o PainelDomu.
- Textos em português do Brasil, simples e diretos. Cores da marca em `tailwind.config.ts`
  (azul `#0560F0` só como destaque e preto `#0B0C10` nas áreas escuras: o token `domu-navy` virou preto em dez/2026, decisão de visual mais premium; nada de violeta). A página inicial tem tema escuro (botão no menu, classe `.dark` no html, regras em globals.css dentro de `.landing`; o que precisa ficar claro leva `theme-keep`). A hero usa a imagem `public/hero-loja.webp` (enviada pelo Alan) sobre fundo `#000820`, que é a cor da borda da imagem. Cantos discretos (pedido do Alan, pílulas e cantos muito redondos "têm cara de IA"): botões e etiquetas `rounded-lg`/`rounded-md`, cartões no máximo `rounded-xl`; nada de `rounded-full` em botão. Destaque dos títulos sempre na serifa itálica (inclusive na hero); sem ícones enfeitando selos e sem cartões flutuando.
- Commit e push só quando o Alan pedir. Nunca expor segredos do `.env`.
