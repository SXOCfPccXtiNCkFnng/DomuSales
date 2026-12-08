import 'server-only';
import { createCipheriv, createDecipheriv, createHash, randomBytes } from 'node:crypto';

/**
 * Cifra segredos da conta (chaves de API dos programas). Formato: v1.iv.tag.dados (base64).
 * A chave fica só no servidor: CREDENTIALS_KEY (32 bytes em base64 ou hex, ou qualquer
 * texto — nesse caso vira SHA-256).
 */
function keyBytes() {
  const raw = process.env.CREDENTIALS_KEY || '';
  if (!raw) throw new Error('CREDENTIALS_KEY ausente no .env');
  if (/^[0-9a-fA-F]{64}$/.test(raw)) return Buffer.from(raw, 'hex');
  try {
    const b64 = Buffer.from(raw, 'base64');
    if (b64.length === 32) return b64;
  } catch {
    /* cai no hash */
  }
  return createHash('sha256').update(raw).digest();
}

export function seal(plain: string) {
  const iv = randomBytes(12);
  const cipher = createCipheriv('aes-256-gcm', keyBytes(), iv);
  const data = Buffer.concat([cipher.update(plain, 'utf8'), cipher.final()]);
  return ['v1', iv.toString('base64'), cipher.getAuthTag().toString('base64'), data.toString('base64')].join('.');
}

export function open(sealed: string) {
  const [version, iv, tag, data] = sealed.split('.');
  if (version !== 'v1' || !iv || !tag || !data) throw new Error('Segredo em formato desconhecido.');
  const decipher = createDecipheriv('aes-256-gcm', keyBytes(), Buffer.from(iv, 'base64'));
  decipher.setAuthTag(Buffer.from(tag, 'base64'));
  return Buffer.concat([decipher.update(Buffer.from(data, 'base64')), decipher.final()]).toString('utf8');
}

export const credentialsKeyConfigured = () => Boolean(process.env.CREDENTIALS_KEY?.trim());
