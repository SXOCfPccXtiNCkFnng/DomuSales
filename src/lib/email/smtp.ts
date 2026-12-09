import 'server-only';
import { randomBytes } from 'node:crypto';
import tls from 'node:tls';

/**
 * Envio por SMTP com TLS direto (porta 465), sem pacote: serve para a caixa de e-mail
 * do próprio domínio (Hostinger: smtp.hostinger.com, usuário e senha da caixa naoresponda@).
 */

export type SmtpConfig = { host: string; port: number; user: string; pass: string };
export type SmtpMessage = { from: string; to: string; replyTo?: string; subject: string; html: string; text: string };

export function smtpConfig(): SmtpConfig | null {
  const host = process.env.SMTP_HOST?.trim();
  const user = process.env.SMTP_USER?.trim();
  const pass = process.env.SMTP_PASS;
  if (!host || !user || !pass) return null;
  return { host, port: Number(process.env.SMTP_PORT) || 465, user, pass };
}

/** "Nome <email@x>" → "email@x". */
export function addressOf(from: string): string {
  return (from.match(/<([^>]+)>/)?.[1] ?? from).trim();
}

const b64 = (s: string) => Buffer.from(s, 'utf8').toString('base64');
const wrap = (s: string) => s.replace(/.{1,76}/g, '$&\r\n');
const encodeWord = (s: string) => (/^[\x20-\x7e]*$/.test(s) ? s : `=?UTF-8?B?${b64(s)}?=`);
const noBreak = (s: string) => {
  if (/[\r\n]/.test(s)) throw new Error('Quebra de linha no cabeçalho do e-mail.');
  return s;
};

function formatFrom(from: string): string {
  const name = from.match(/^\s*([^<]+?)\s*</)?.[1];
  const addr = addressOf(from);
  return name ? `${encodeWord(name.replace(/"/g, ''))} <${addr}>` : addr;
}

function buildMessage(msg: SmtpMessage, domain: string): string {
  const boundary = `ds_${randomBytes(12).toString('hex')}`;
  const headers = [
    `From: ${noBreak(formatFrom(msg.from))}`,
    `To: ${noBreak(msg.to)}`,
    msg.replyTo ? `Reply-To: ${noBreak(msg.replyTo)}` : '',
    `Subject: ${encodeWord(noBreak(msg.subject))}`,
    `Date: ${new Date().toUTCString()}`,
    `Message-ID: <${randomBytes(16).toString('hex')}@${domain}>`,
    'MIME-Version: 1.0',
    `Content-Type: multipart/alternative; boundary="${boundary}"`,
  ].filter(Boolean);
  const part = (type: string, body: string) => [`--${boundary}`, `Content-Type: ${type}; charset=UTF-8`, 'Content-Transfer-Encoding: base64', '', wrap(b64(body))].join('\r\n');
  return [...headers, '', part('text/plain', msg.text), part('text/html', msg.html), `--${boundary}--`, ''].join('\r\n');
}

/** Conversa SMTP: cada comando espera a resposta com o código certo. */
export function sendSmtp(cfg: SmtpConfig, msg: SmtpMessage, timeoutMs = 15_000): Promise<void> {
  const fromAddr = addressOf(msg.from);
  const domain = fromAddr.split('@')[1] || 'localhost';
  return new Promise((resolve, reject) => {
    const socket = tls.connect({ host: cfg.host, port: cfg.port, servername: cfg.host });
    let buffer = '';
    let waiting: { code: number; resolve: () => void } | null = null;
    let done = false;

    const fail = (err: Error) => {
      if (done) return;
      done = true;
      socket.destroy();
      reject(err);
    };
    socket.setTimeout(timeoutMs, () => fail(new Error('SMTP sem resposta (tempo esgotado).')));
    socket.on('error', fail);
    socket.on('close', () => fail(new Error('SMTP fechou a conexão.')));

    socket.on('data', (chunk) => {
      buffer += chunk.toString('utf8');
      // Resposta completa: última linha no formato "250 texto" (com espaço, não hífen).
      const lines = buffer.split('\r\n');
      const last = lines.length >= 2 ? lines[lines.length - 2] : '';
      if (!/^\d{3} /.test(last)) return;
      buffer = '';
      const code = Number(last.slice(0, 3));
      const w = waiting;
      waiting = null;
      if (!w) return;
      if (code !== w.code) fail(new Error(`SMTP respondeu ${last.slice(0, 200)}`));
      else w.resolve();
    });

    const expect = (code: number) => new Promise<void>((res) => (waiting = { code, resolve: res }));
    const send = (line: string, code: number) => {
      const p = expect(code);
      socket.write(`${line}\r\n`);
      return p;
    };

    (async () => {
      await expect(220);
      await send(`EHLO ${domain}`, 250);
      await send('AUTH LOGIN', 334);
      await send(Buffer.from(cfg.user).toString('base64'), 334);
      await send(Buffer.from(cfg.pass).toString('base64'), 235);
      await send(`MAIL FROM:<${fromAddr}>`, 250);
      await send(`RCPT TO:<${noBreak(msg.to)}>`, 250);
      await send('DATA', 354);
      // Base64 nunca começa linha com ".", então não precisa duplicar pontos.
      await send(`${buildMessage(msg, domain)}\r\n.`, 250);
      done = true;
      socket.end('QUIT\r\n');
      resolve();
    })().catch((e: Error) => fail(e));
  });
}
