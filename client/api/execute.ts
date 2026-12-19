import { allowCors, isValidLanguageId, parseBody, runInSandbox, type LanguageId, type VercelRequest, type VercelResponse } from './_lib/core.js';

export default async function handler(req: VercelRequest, res: VercelResponse) {
  allowCors(res);
  if (req.method === 'OPTIONS') return res.status(204).end();
  if (req.method !== 'POST') return res.status(405).json({ error: 'Use POST.' });
  const body = parseBody(req);
  const code = typeof body.code === 'string' ? body.code : '';
  const lang = typeof body.language === 'string' ? body.language : '';
  const stdin = typeof body.stdin === 'string' ? body.stdin : '';
  if (!code.trim() || !isValidLanguageId(lang)) return res.status(400).json({ error: 'Valid code and language are required.' });
  const result = await runInSandbox(code, lang as LanguageId, stdin);
  res.status(200).json(result);
}
