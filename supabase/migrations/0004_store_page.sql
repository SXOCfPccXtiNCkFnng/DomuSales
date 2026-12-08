-- Página da loja mais completa: frase do topo, "sobre", destaques e imagem de fundo.
-- Rodar depois de 0003_store_setup.sql.

ALTER TABLE public.stores ADD COLUMN IF NOT EXISTS headline VARCHAR(80);
ALTER TABLE public.stores ADD COLUMN IF NOT EXISTS about VARCHAR(480);
-- Até 3 destaques: [{ "title": "...", "text": "..." }]
ALTER TABLE public.stores ADD COLUMN IF NOT EXISTS highlights JSONB NOT NULL DEFAULT '[]'::jsonb;
-- Foto pronta (/fundos/...) ou arquivo no Storage (bucket "lojas"), enviado ou criado pela IA.
ALTER TABLE public.stores ADD COLUMN IF NOT EXISTS hero_image_url TEXT;
-- Estilo do topo e fonte escolhidos na criação (listas em src/lib/store/look.ts).
ALTER TABLE public.stores ADD COLUMN IF NOT EXISTS hero_style VARCHAR(20) NOT NULL DEFAULT 'classico'
  CHECK (hero_style IN ('classico', 'centro', 'dividido'));
ALTER TABLE public.stores ADD COLUMN IF NOT EXISTS font VARCHAR(20) NOT NULL DEFAULT 'moderna'
  CHECK (font IN ('moderna', 'elegante', 'delicada', 'marcante'));

-- Bucket público das imagens das lojas (leitura pública; só o servidor grava, com a service role).
INSERT INTO storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
VALUES ('lojas', 'lojas', true, 5242880, ARRAY['image/jpeg', 'image/png', 'image/webp'])
ON CONFLICT (id) DO NOTHING;
