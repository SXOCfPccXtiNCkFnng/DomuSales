-- Criação de loja pelo painel: WhatsApp dos pedidos e produtos próprios.
-- Rodar depois de 0001_init.sql e 0002_auth.sql.

-- WhatsApp que recebe os pedidos dos produtos próprios (só números, com 55 na frente).
ALTER TABLE public.stores ADD COLUMN IF NOT EXISTS whatsapp VARCHAR(15)
  CHECK (whatsapp IS NULL OR whatsapp ~ '^55[0-9]{10,11}$');

-- Produto próprio (canal ESTOQUE_PROPRIO) não tem link de afiliado: o pedido vai pelo WhatsApp.
ALTER TABLE public.products ALTER COLUMN affiliate_url DROP NOT NULL;
ALTER TABLE public.products DROP CONSTRAINT IF EXISTS products_url_required;
ALTER TABLE public.products ADD CONSTRAINT products_url_required
  CHECK (channel = 'ESTOQUE_PROPRIO' OR affiliate_url IS NOT NULL);

CREATE INDEX IF NOT EXISTS idx_stores_account ON public.stores (account_id);
CREATE INDEX IF NOT EXISTS idx_store_products_position ON public.store_products (store_id, position);
