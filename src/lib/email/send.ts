import 'server-only';
import { sendSmtp, smtpConfig } from './smtp';

/**
 * Envio de e-mail. Dois caminhos, o primeiro que estiver configurado:
 * 1. SMTP da caixa do domínio (SMTP_HOST/SMTP_USER/SMTP_PASS; Hostinger: naoresponda@domutech.digital).
 * 2. Resend (RESEND_API_KEY), se um dia trocar.
 * Sem nenhum, não envia: só registra no log (cadastro e recuperação de senha nunca quebram por causa do e-mail).
 */

export const EMAIL_FROM = process.env.EMAIL_FROM || 'Domu Sales <naoresponda@domutech.digital>';
export const EMAIL_REPLY_TO = process.env.EMAIL_REPLY_TO || 'contato@domutech.digital';

export const emailProvider = (): 'smtp' | 'resend' | null => (smtpConfig() ? 'smtp' : process.env.RESEND_API_KEY?.trim() ? 'resend' : null);
export const emailEnabled = () => emailProvider() !== null;

export type EmailMessage = { to: string; subject: string; html: string; text: string };

export async function sendEmail(msg: EmailMessage): Promise<{ ok: boolean; skipped?: boolean; error?: string }> {
  const smtp = smtpConfig();
  if (smtp) {
    try {
      await sendSmtp(smtp, { from: EMAIL_FROM, to: msg.to, replyTo: EMAIL_REPLY_TO, subject: msg.subject, html: msg.html, text: msg.text });
      return { ok: true };
    } catch (e) {
      console.error('[email] SMTP falhou:', e instanceof Error ? e.message : e);
      return { ok: false, error: 'falha no SMTP' };
    }
  }

  const key = process.env.RESEND_API_KEY?.trim();
  if (!key) {
    console.info(`[email] sem SMTP nem Resend configurado: "${msg.subject}" não foi enviado.`);
    return { ok: false, skipped: true };
  }
  try {
    const res = await fetch('https://api.resend.com/emails', {
      method: 'POST',
      headers: { Authorization: `Bearer ${key}`, 'Content-Type': 'application/json' },
      body: JSON.stringify({ from: EMAIL_FROM, to: [msg.to], reply_to: EMAIL_REPLY_TO, subject: msg.subject, html: msg.html, text: msg.text }),
      signal: AbortSignal.timeout(10_000),
      cache: 'no-store',
    });
    if (!res.ok) {
      const body = await res.text().catch(() => '');
      console.error(`[email] Resend respondeu ${res.status}: ${body.slice(0, 300)}`);
      return { ok: false, error: `Resend ${res.status}` };
    }
    return { ok: true };
  } catch (e) {
    console.error('[email] falha ao enviar', e);
    return { ok: false, error: 'falha de rede' };
  }
}
