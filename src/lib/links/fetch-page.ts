import 'server-only';
import { lookup } from 'node:dns/promises';
import { isIP } from 'node:net';

/**
 * Busca uma página de produto colada pela pessoa, com cuidado: só http(s), sem endereços
 * internos (localhost, rede privada), no máximo 5 redirecionamentos, 8 s e 1,5 MB.
 */

const MAX_BYTES = 1_500_000;
const UA = 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0 Safari/537.36';

function privateIp(ip: string): boolean {
  if (isIP(ip) === 6) {
    const v = ip.toLowerCase();
    if (v === '::1' || v === '::' || v.startsWith('fc') || v.startsWith('fd') || v.startsWith('fe80')) return true;
    const mapped = v.match(/::ffff:(\d+\.\d+\.\d+\.\d+)$/);
    return mapped ? privateIp(mapped[1]) : false;
  }
  const [a, b] = ip.split('.').map(Number);
  return (
    a === 10 || a === 127 || a === 0 || (a === 169 && b === 254) || (a === 172 && b >= 16 && b <= 31) || (a === 192 && b === 168) || (a === 100 && b >= 64 && b <= 127) || a >= 224
  );
}

async function safeHost(u: URL): Promise<boolean> {
  if (u.protocol !== 'https:' && u.protocol !== 'http:') return false;
  const host = u.hostname.toLowerCase();
  if (host === 'localhost' || host.endsWith('.local') || host.endsWith('.internal')) return false;
  if (isIP(host)) return !privateIp(host);
  try {
    const addrs = await lookup(host, { all: true });
    return addrs.length > 0 && addrs.every((a) => !privateIp(a.address));
  } catch {
    return false;
  }
}

export type FetchedPage = { url: string; html: string; status: number };

/** Segue os redirecionamentos e devolve o endereço final (e o HTML, se pedido). */
export async function fetchPage(raw: string, { body = true }: { body?: boolean } = {}): Promise<FetchedPage | null> {
  let url: URL;
  try {
    url = new URL(raw);
  } catch {
    return null;
  }
  const deadline = AbortSignal.timeout(8_000);
  for (let hop = 0; hop < 6; hop++) {
    if (!(await safeHost(url))) return null;
    let res: Response;
    try {
      res = await fetch(url, {
        redirect: 'manual',
        signal: deadline,
        cache: 'no-store',
        headers: { 'User-Agent': UA, Accept: 'text/html,application/xhtml+xml', 'Accept-Language': 'pt-BR,pt;q=0.9' },
      });
    } catch {
      return null;
    }
    if (res.status >= 300 && res.status < 400) {
      const loc = res.headers.get('location');
      if (!loc) return null;
      url = new URL(loc, url);
      continue;
    }
    if (!body) return { url: url.toString(), html: '', status: res.status };
    const type = res.headers.get('content-type') ?? '';
    if (!type.includes('html')) return { url: url.toString(), html: '', status: res.status };
    const reader = res.body?.getReader();
    if (!reader) return { url: url.toString(), html: '', status: res.status };
    const chunks: Uint8Array[] = [];
    let size = 0;
    while (size < MAX_BYTES) {
      const { done, value } = await reader.read().catch(() => ({ done: true, value: undefined }));
      if (done || !value) break;
      chunks.push(value);
      size += value.length;
    }
    reader.cancel().catch(() => {});
    return { url: url.toString(), html: Buffer.concat(chunks).toString('utf8'), status: res.status };
  }
  return null;
}

/** Baixa uma imagem (foto do produto) com as mesmas proteções: só imagem, até 6 MB, 10 s. */
export async function fetchImage(raw: string, maxBytes = 6_000_000): Promise<{ bytes: Buffer; mime: string } | null> {
  let url: URL;
  try {
    url = new URL(raw);
  } catch {
    return null;
  }
  const deadline = AbortSignal.timeout(10_000);
  for (let hop = 0; hop < 6; hop++) {
    if (!(await safeHost(url))) return null;
    let res: Response;
    try {
      res = await fetch(url, { redirect: 'manual', signal: deadline, cache: 'no-store', headers: { 'User-Agent': UA, Accept: 'image/*' } });
    } catch {
      return null;
    }
    if (res.status >= 300 && res.status < 400) {
      const loc = res.headers.get('location');
      if (!loc) return null;
      url = new URL(loc, url);
      continue;
    }
    const mime = (res.headers.get('content-type') ?? '').split(';')[0].trim().toLowerCase();
    if (!res.ok || !/^image\/(jpeg|png|webp)$/.test(mime)) return null;
    const reader = res.body?.getReader();
    if (!reader) return null;
    const chunks: Uint8Array[] = [];
    let size = 0;
    while (true) {
      const { done, value } = await reader.read().catch(() => ({ done: true, value: undefined }));
      if (done || !value) break;
      size += value.length;
      if (size > maxBytes) {
        reader.cancel().catch(() => {});
        return null;
      }
      chunks.push(value);
    }
    return { bytes: Buffer.concat(chunks), mime };
  }
  return null;
}
