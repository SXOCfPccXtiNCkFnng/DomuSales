// node scripts/tutoriais/stitch.js <nome> <startMs>: junta os quadros (nome do arquivo = ms desde o começo) em public/tutoriais/<nome>.mp4 e a capa <nome>.jpg
const fs = require('fs');
const path = require('path');
const { execFileSync } = require('child_process');
const name = process.argv[2];
const startMs = Number(process.argv[3] || 0);
const posterMs = Number(process.argv[4] || startMs + 700);
const ROOT = path.resolve(__dirname, '../..');
const dir = path.join(ROOT, '.playwright-mcp/rec/out', name);
const outDir = path.join(ROOT, 'public/tutoriais');
fs.mkdirSync(outDir, { recursive: true });
const all = fs
  .readdirSync(dir)
  .filter((f) => f.endsWith('.jpg'))
  .sort();
// Começa na capa com o título (corta o carregamento da página antes dela).
const frames = all.filter((f) => Number(f.slice(0, -4)) >= startMs);
// Começa no primeiro quadro com a página já desenhada (pula o branco do carregamento, ~0,4 s).
const times = frames.map((f) => Number(f.slice(0, -4)));
const lines = [];
for (let i = 0; i < frames.length; i++) {
  const d = i + 1 < frames.length ? (times[i + 1] - times[i]) / 1000 : 0.8;
  lines.push(`file '${path.join(dir, frames[i]).replace(/\\/g, '/')}'`, `duration ${d.toFixed(3)}`);
}
lines.push(`file '${path.join(dir, frames[frames.length - 1]).replace(/\\/g, '/')}'`);
const list = path.join(dir, '_list.txt');
fs.writeFileSync(list, lines.join('\n'));
const mp4 = path.join(outDir, name + '.mp4');
execFileSync('ffmpeg', [
  '-v',
  'error',
  '-y',
  '-f',
  'concat',
  '-safe',
  '0',
  '-i',
  list,
  '-vf',
  'fps=30,format=yuv420p',
  '-c:v',
  'libx264',
  '-preset',
  'slow',
  '-crf',
  '27',
  '-movflags',
  '+faststart',
  '-an',
  mp4,
]);
const posterFrame = frames.reduce((best, f) => (Math.abs(Number(f.slice(0, -4)) - posterMs) < Math.abs(Number(best.slice(0, -4)) - posterMs) ? f : best), frames[0]);
execFileSync('ffmpeg', ['-v', 'error', '-y', '-i', path.join(dir, posterFrame), '-vf', 'scale=960:-2', '-q:v', '4', path.join(outDir, name + '.jpg')]);
const kb = Math.round(fs.statSync(mp4).size / 1024);
console.log(`${name}: ${frames.length} quadros, ${(times[times.length - 1] / 1000).toFixed(1)} s, ${kb} KB`);
