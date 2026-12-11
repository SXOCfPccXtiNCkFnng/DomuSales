await h.go('/painel/atendente');
await h.title('Tutorial · Pro', 'Atendente de IA no WhatsApp', 'Ela responde os clientes da loja e chama você quando precisa', 3200, [
  'Responde dúvidas sobre os produtos, preço e entrega, a qualquer hora',
  'Manda o link certo do produto e anota os pedidos dos produtos seus',
  'Chama você quando a conversa precisa de uma pessoa',
]);
await h.untitle();
await h.cap('Em <b>Atendente IA</b>, clique em <b>Conectar WhatsApp</b>', 1800);
await h.cap('Abre a janela oficial da Meta: leia o QR code com o WhatsApp Business', 300);
await h.scroll(350, 12);
await h.wait(2200);
await h.cap('O número continua funcionando no seu celular. A IA só ajuda a responder', 300);
await h.scroll(350, 12);
await h.wait(2200);
await h.cap('Depois, ajuste o jeito de falar e ligue a atendente', 2400);
return await h.done();
