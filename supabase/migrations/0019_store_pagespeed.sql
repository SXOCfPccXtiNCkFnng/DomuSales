-- Nota do Google (PageSpeed Insights) de cada loja, no celular e no computador.
-- Guarda a última medição para a tela "Loja no Google" abrir na hora (medir leva uns 30 s).
-- Sem esta tabela, a tela mede de novo a cada vez que abre (funciona, só fica mais lenta).

CREATE TABLE IF NOT EXISTS public.store_pagespeed (
    store_id UUID NOT NULL REFERENCES public.stores(id) ON DELETE CASCADE,
    strategy VARCHAR(10) NOT NULL CHECK (strategy IN ('mobile', 'desktop')),
    result JSONB NOT NULL,
    fetched_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    PRIMARY KEY (store_id, strategy)
);

ALTER TABLE public.store_pagespeed ENABLE ROW LEVEL SECURITY;
-- Sem políticas: só o servidor (service role) lê e grava.
