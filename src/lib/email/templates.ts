import 'server-only';
import { EMAIL_REPLY_TO } from './send';

/**
 * Modelos dos e-mails. HTML em tabelas com estilo na própria tag (é o que o Gmail, o Outlook e
 * o Apple Mail entendem), 600 px de largura, e sempre uma versão em texto puro.
 * Visual da marca: topo preto, azul #0560F0 só no destaque e no botão, título com a parte final
 * em serifa itálica.
 */

const APP_URL = (process.env.NEXT_PUBLIC_APP_URL || 'https://sales.domutech.digital').replace(/\/$/, '');
const BLUE = '#0560F0';
const INK = '#0B0C10';
const MUTED = '#5B6170';
const SANS = "-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,Helvetica,Arial,sans-serif";
const SERIF = "Georgia,'Times New Roman',serif";

const esc = (s: string) => s.replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c] as string);
export const firstName = (name: string) => name.trim().split(/\s+/)[0] || name.trim();

function button(href: string, label: string) {
  return `<table role="presentation" cellpadding="0" cellspacing="0" border="0" style="margin:28px 0 8px"><tr><td style="border-radius:8px;background:${BLUE}">
  <a href="${esc(href)}" style="display:inline-block;padding:15px 26px;font:600 16px/1 ${SANS};color:#ffffff;text-decoration:none;border-radius:8px">${esc(label)}</a>
</td></tr></table>`;
}

/** Título com a parte final em serifa itálica azul (o jeito da marca). */
function title(plain: string, accent: string) {
  return `<h1 style="margin:0;font:800 30px/1.15 ${SANS};letter-spacing:-0.02em;color:${INK}">${esc(plain)} <span style="font-family:${SERIF};font-style:italic;font-weight:400;color:${BLUE}">${esc(accent)}</span></h1>`;
}

const p = (html: string, extra = '') => `<p style="margin:16px 0 0;font:400 16px/1.6 ${SANS};color:${MUTED};${extra}">${html}</p>`;

function layout({ preheader, body }: { preheader: string; body: string }) {
  return `<!DOCTYPE html>
<html lang="pt-BR"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta name="color-scheme" content="light"><meta name="supported-color-schemes" content="light"><title>Domu Sales</title></head>
<body style="margin:0;padding:0;background:#F3F4F7">
<div style="display:none;max-height:0;overflow:hidden;opacity:0;color:transparent">${esc(preheader)}</div>
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="background:#F3F4F7"><tr><td align="center" style="padding:32px 12px">
  <table role="presentation" width="600" cellpadding="0" cellspacing="0" border="0" style="width:100%;max-width:600px">
    <tr><td style="background:${INK};border-radius:12px 12px 0 0;padding:22px 32px">
      <table role="presentation" cellpadding="0" cellspacing="0" border="0"><tr>
        <td style="vertical-align:middle"><img src="${APP_URL}/logo-domu.png" width="32" height="32" alt="" style="display:block;border:0;border-radius:6px"></td>
        <td style="vertical-align:middle;padding-left:10px;font:800 18px/1 ${SANS};letter-spacing:-0.02em;color:#ffffff">Domu <span style="color:#7FB0FF">Sales</span></td>
      </tr></table>
    </td></tr>
    <tr><td style="background:#ffffff;border-radius:0 0 12px 12px;padding:40px 32px 36px">${body}</td></tr>
    <tr><td style="padding:24px 32px;font:400 13px/1.6 ${SANS};color:#8A90A0;text-align:center">
      Dúvidas? Responda este e-mail ou escreva para <a href="mailto:${EMAIL_REPLY_TO}" style="color:#5B6170">${EMAIL_REPLY_TO}</a>.<br>
      Domu Sales, um produto da Domu Tech · <a href="${APP_URL}/termos" style="color:#8A90A0">Termos</a> · <a href="${APP_URL}/privacidade" style="color:#8A90A0">Privacidade</a>
    </td></tr>
  </table>
</td></tr></table>
</body></html>`;
}

/** Boas-vindas, logo depois do cadastro. */
export function welcomeEmail(name: string) {
  const first = firstName(name);
  const steps = [
    ['Escolha o plano', 'Inicial para testar, Essencial com vídeos de IA ou Pro com o WhatsApp no automático.'],
    ['Monte a loja', 'Dê um nome, escolha o visual e a IA escreve os textos.'],
    ['Cole os links', 'Shopee, Mercado Livre, Amazon e mais: nome, preço e foto vêm sozinhos.'],
    ['Divulgue', 'Coloque o link na bio, no status e nos vídeos. Cada clique aparece no painel.'],
  ];
  const stepRows = steps
    .map(
      ([t, d], i) => `<tr><td style="padding:0 0 14px">
  <table role="presentation" cellpadding="0" cellspacing="0" border="0" width="100%"><tr>
    <td width="36" style="vertical-align:top"><div style="width:28px;height:28px;border-radius:6px;background:#EAF1FF;color:${BLUE};font:700 14px/28px ${SANS};text-align:center">${i + 1}</div></td>
    <td style="vertical-align:top;font:400 15px/1.5 ${SANS};color:${MUTED}"><strong style="color:${INK};font-weight:600">${esc(t)}.</strong> ${esc(d)}</td>
  </tr></table>
</td></tr>`,
    )
    .join('');

  const html = layout({
    preheader: `Sua conta está pronta, ${first}. Veja como colocar sua loja no ar ainda hoje.`,
    body: `${title(`Boas-vindas, ${first}!`, 'Sua loja começa agora.')}
${p('Sua conta na Domu Sales está pronta. Aqui você monta uma loja online <strong style="color:#0B0C10">sem precisar ter produto</strong>: vende o que as grandes lojas entregam e ganha comissão, e ainda coloca na mesma vitrine o que você tem em mãos.')}
<table role="presentation" cellpadding="0" cellspacing="0" border="0" width="100%" style="margin-top:28px;background:#F7F8FA;border-radius:10px"><tr><td style="padding:24px 22px 10px">
  <p style="margin:0 0 16px;font:700 13px/1 ${SANS};letter-spacing:0.08em;text-transform:uppercase;color:${INK}">Em 4 passos</p>
  <table role="presentation" cellpadding="0" cellspacing="0" border="0" width="100%">${stepRows}</table>
</td></tr></table>
${button(`${APP_URL}/painel`, 'Entrar e criar minha loja')}
${p('Dica: comece com 6 a 10 produtos de um nicho só (casa, beleza, tecnologia). Loja com cara de especialista vende mais.', 'font-size:14px')}
${p(`Bom trabalho e boas vendas,<br><strong style="color:${INK}">Equipe Domu Sales</strong>`)}`,
  });

  const text = `Boas-vindas, ${first}! Sua loja começa agora.

Sua conta na Domu Sales está pronta. Aqui você monta uma loja online sem precisar ter produto.

Em 4 passos:
${steps.map(([t, d], i) => `${i + 1}. ${t}. ${d}`).join('\n')}

Entre e crie sua loja: ${APP_URL}/painel

Dúvidas? Responda este e-mail ou escreva para ${EMAIL_REPLY_TO}.
Equipe Domu Sales`;

  return { subject: `Boas-vindas à Domu Sales, ${first}`, html, text };
}

/** Link para criar uma senha nova (vale 1 hora). */
export function resetEmail(name: string, link: string) {
  const first = firstName(name);
  const html = layout({
    preheader: 'Use o link para criar uma senha nova. Ele vale por 1 hora.',
    body: `${title(`Oi, ${first}.`, 'Vamos criar uma senha nova?')}
${p('Recebemos um pedido para trocar a senha da sua conta na Domu Sales. Toque no botão para escolher a nova senha.')}
${button(link, 'Criar senha nova')}
${p('O link vale por <strong style="color:#0B0C10">1 hora</strong> e funciona uma vez só. Se o botão não abrir, copie e cole este endereço no navegador:', 'font-size:14px')}
<p style="margin:8px 0 0;font:400 13px/1.5 ${SANS};word-break:break-all"><a href="${esc(link)}" style="color:${BLUE}">${esc(link)}</a></p>
${p('Não foi você? Pode ignorar este e-mail: sua senha continua a mesma.', 'font-size:14px')}`,
  });
  const text = `Oi, ${first}.

Recebemos um pedido para trocar a senha da sua conta na Domu Sales.
Crie a senha nova por este link (vale 1 hora, uma vez só):
${link}

Não foi você? Ignore este e-mail: sua senha continua a mesma.`;
  return { subject: 'Crie uma senha nova na Domu Sales', html, text };
}

/** Aviso de que a senha mudou (segurança). */
export function passwordChangedEmail(name: string) {
  const first = firstName(name);
  const html = layout({
    preheader: 'A senha da sua conta foi trocada agora.',
    body: `${title(`Oi, ${first}.`, 'Sua senha foi trocada.')}
${p('A senha da sua conta na Domu Sales acabou de ser trocada, e os aparelhos que estavam conectados foram desconectados.')}
${p(`Se foi você, está tudo certo. Se não foi, peça uma senha nova agora e responda este e-mail para a gente te ajudar.`)}
${button(`${APP_URL}/esqueci-senha`, 'Não fui eu: criar senha nova')}`,
  });
  const text = `Oi, ${first}.

A senha da sua conta na Domu Sales acabou de ser trocada.
Se não foi você, crie uma senha nova em ${APP_URL}/esqueci-senha e responda este e-mail.`;
  return { subject: 'Sua senha da Domu Sales foi trocada', html, text };
}
