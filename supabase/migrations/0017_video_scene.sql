-- 0017: vídeos com IA, lugar e detalhes da cena. Guardados para o "Refazer com ajustes" abrir com o que
-- foi pedido. Sem esta migração tudo funciona, só o refazer não traz o lugar e os detalhes.
ALTER TABLE public.ai_videos ADD COLUMN IF NOT EXISTS scene VARCHAR(20);
ALTER TABLE public.ai_videos ADD COLUMN IF NOT EXISTS direction VARCHAR(400);
