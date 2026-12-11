await h.go('/painel/disparos');
await h.title('Tutorial · Pro', 'Disparos no WhatsApp', 'Ofertas para quem já conversou com a sua loja', 3200, [
  'Mensagens aprovadas pela Meta, criadas sozinhas quando você conecta o WhatsApp',
  '"Preencher com um produto": foto, nome, preço e link entram sozinhos',
  'Mande agora ou agende. Quem pediu para sair fica de fora',
]);
await h.untitle();
await h.cap('Em <b>Disparos</b>, escolha a mensagem e preencha com um produto da loja', 2200);
await h.cap('Vai só para quem já conversou com a loja: assim o seu número não é bloqueado', 300);
await h.scroll(300, 10);
await h.wait(2400);
await h.cap('No mesmo lugar fica o <b>Grupo de achadinhos</b>, para postar no seu grupo', 300);
await h.move(p.getByRole('heading', { name: 'Grupo de achadinhos' }).first());
await h.wait(2400);
return await h.done();
