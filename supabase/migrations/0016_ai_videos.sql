-- 0016: vídeos com IA (plano Pro). A pessoa manda uma foto dela e escolhe um produto; a IA cria um vídeo
-- vertical dela falando do produto. A foto da pessoa não é guardada: só vai para a geração.
-- O vídeo fica no bucket privado "videos" (pasta da conta), aberto na tela com link assinado.

CREATE TABLE IF NOT EXISTS public.ai_videos (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    account_id UUID NOT NULL REFERENCES public.accounts(id) ON DELETE CASCADE,
    product_id UUID REFERENCES public.products(id) ON DELETE SET NULL,
    product_title VARCHAR(300) NOT NULL,
    style VARCHAR(20) NOT NULL,
    duration SMALLINT NOT NULL DEFAULT 10,
    script VARCHAR(300) NOT NULL,
    caption VARCHAR(600),
    status VARCHAR(20) NOT NULL DEFAULT 'PROCESSING' CHECK (status IN ('PROCESSING', 'DONE', 'FAILED')),
    video_path TEXT,
    error VARCHAR(300),
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    finished_at TIMESTAMPTZ
);

CREATE INDEX IF NOT EXISTS idx_ai_videos_account ON public.ai_videos (account_id, created_at DESC);

ALTER TABLE public.ai_videos ENABLE ROW LEVEL SECURITY;

-- Bucket privado dos vídeos (só o servidor grava e gera os links assinados).
INSERT INTO storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
VALUES ('videos', 'videos', false, 52428800, ARRAY['video/mp4'])
ON CONFLICT (id) DO NOTHING;
