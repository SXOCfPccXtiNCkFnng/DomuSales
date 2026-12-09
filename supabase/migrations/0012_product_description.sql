-- 0012: descrição de cada produto escrita pela IA (ajuda no Google: texto próprio em cada página de produto).
-- description_title guarda o nome usado para escrever; se o nome mudar, a descrição é escrita de novo.
ALTER TABLE public.products ADD COLUMN IF NOT EXISTS description TEXT;
ALTER TABLE public.products ADD COLUMN IF NOT EXISTS description_title TEXT;
