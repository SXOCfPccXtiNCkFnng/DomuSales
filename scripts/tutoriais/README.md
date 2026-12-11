# Vídeos dos tutoriais (Comece a vender)

Vídeos sem som de `public/tutoriais/<nome>.mp4` (e a capa `<nome>.jpg`), gravados no **modo demonstração**
com o Playwright MCP: cursor desenhado, legendas na tela e uma capa com o título.

Como refazer um vídeo (quando a tela mudar):

1. Suba o site em modo demonstração: `NEXT_PUBLIC_SUPABASE_URL= SUPABASE_SERVICE_ROLE_KEY= NEXT_PUBLIC_SUPABASE_ANON_KEY= npx next dev -p 3001`.
2. Ajuste o roteiro em `steps/<nome>.js` (variáveis `p` = página e `h` = ajudantes: `go`, `title`, `cap`, `click`, `type`, `move`, `scroll`, `wait`, `done`).
3. `node scripts/tutoriais/build.js` (gera `.playwright-mcp/rec/<nome>.js`).
4. No Playwright MCP: `browser_run_code_unsafe` com `filename: .playwright-mcp/rec/<nome>.js`. Ele devolve `{ dir, start }`.
   O gravador tira fotos da tela em sequência (o recordVideo do Playwright não salvou o arquivo nesta máquina).
   Roteiros com mais de ~55 s podem ser cortados pelo MCP.
5. `node scripts/tutoriais/stitch.js <nome> <start>` (precisa do ffmpeg) gera o MP4 e a capa em `public/tutoriais`.
   Se a pasta de quadros já existir, apague antes de gravar de novo.
