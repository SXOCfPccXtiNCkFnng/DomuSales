// Junta prelude.js com steps/<nome>.js em .playwright-mcp/rec/<nome>.js (o Playwright MCP só lê arquivos dentro do projeto).
const fs = require('fs');
const path = require('path');
const dir = __dirname;
const OUT = path.resolve(__dirname, '../../.playwright-mcp/rec');
fs.mkdirSync(OUT, { recursive: true });
const prelude = fs.readFileSync(path.join(dir, 'prelude.js'), 'utf8');
for (const f of fs.readdirSync(path.join(dir, 'steps'))) {
  const steps = fs.readFileSync(path.join(dir, 'steps', f), 'utf8');
  fs.writeFileSync(path.join(OUT, f), prelude.replace('// __STEPS__', () => steps).replace('__NAME__', f.replace(/\.js$/, '')));
}
console.log('ok');
