'use server';

import { currentAccount } from '@/lib/auth/session';
import { getAccountProducts, getHistory, getPrograms } from '@/lib/painel/queries';
import { answerQuestion, buildFacts } from './tips';

/* Até 20 perguntas por conta por dia (a IA custa por chamada). Fica na memória do servidor. */
const LIMIT = 20;
const usage = new Map<string, { day: string; n: number }>();

export type AskResult = { ok: true; answer: string } | { ok: false; message: string };

export async function askTipsAction(question: string): Promise<AskResult> {
  const q = String(question ?? '').trim();
  if (q.length < 3) return { ok: false, message: 'Escreva a sua pergunta.' };
  const account = await currentAccount();
  if (!account) return { ok: false, message: 'Entre na sua conta para perguntar.' };
  const day = new Date().toISOString().slice(0, 10);
  const u = usage.get(account.id);
  const cur = u && u.day === day ? u : { day, n: 0 };
  if (cur.n >= LIMIT) return { ok: false, message: 'Você chegou ao limite de perguntas de hoje. Tente de novo amanhã.' };
  cur.n += 1;
  usage.set(account.id, cur);
  const [products, history, programs] = await Promise.all([getAccountProducts(account), getHistory(account), getPrograms(account)]);
  const answer = await answerQuestion(buildFacts(products, history, programs), q);
  return answer ? { ok: true, answer } : { ok: false, message: 'A IA não respondeu agora. Tente de novo em instantes.' };
}
