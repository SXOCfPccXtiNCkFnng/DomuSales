# Domu Sales

Lojas de vitrine para afiliados (20 programas: Shopee, Mercado Livre, Amazon, Hotmart, Kiwify, Natura...) e vendedores, com painel de vendas,
Dicas da IA e atendente de IA no WhatsApp. Endereço: `sales.domutech.digital`.

## Rodar

```bash
npm install
npm run dev   # http://localhost:3001
```

## Rotas

| Rota | O que é |
|---|---|
| `/` | Página de vendas |
| `/entrar`, `/cadastro` | Login e cadastro (modo demonstração por enquanto) |
| `/painel` | Painel: lojas, produtos, programas, vendas, Dicas da IA, atendente, configurações |
| `/<loja>` | Vitrine pública da loja (ex.: `/achadinhos-da-ana`) |
| `/r/<produto>` | Link curto: conta o clique e manda para o link de afiliado |

## Estado

- Telas prontas com dados de exemplo (`src/lib/demo.ts`).
- Programas de afiliados: lista única em `src/lib/channels.ts` (nome, cor, grupo, domínios para
  reconhecer o link colado, e se tem API de vendas). Programa novo = uma linha nesse arquivo.
- Banco: `supabase/migrations/0001_init.sql` (projeto Supabase novo, separado do PainelDomu).
- Próximo: login real, CRUD de lojas e produtos no Supabase, contagem de cliques, API de afiliados da
  Shopee, conversões da Hotmart, Dicas da IA (Gemini) e atendente/disparo via API interna do PainelDomu.
