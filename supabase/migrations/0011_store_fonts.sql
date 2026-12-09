-- 0011: mais opções de fonte para a loja (Geométrica, Amigável e Clássica).
-- A lista vale também no servidor (lib/store/look.ts); aqui só troca o CHECK da coluna.
DO $$
DECLARE c TEXT;
BEGIN
  FOR c IN
    SELECT con.conname FROM pg_constraint con
    JOIN pg_class rel ON rel.oid = con.conrelid
    JOIN pg_namespace nsp ON nsp.oid = rel.relnamespace
    WHERE nsp.nspname = 'public' AND rel.relname = 'stores' AND con.contype = 'c'
      AND pg_get_constraintdef(con.oid) ILIKE '%font%'
  LOOP
    EXECUTE format('ALTER TABLE public.stores DROP CONSTRAINT %I', c);
  END LOOP;
END $$;

ALTER TABLE public.stores ADD CONSTRAINT stores_font_check
  CHECK (font IN ('moderna', 'geometrica', 'amigavel', 'marcante', 'elegante', 'classica', 'delicada'));
