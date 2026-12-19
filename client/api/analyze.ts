import { allowCors, analyzeCode, detectLanguage, isValidLanguageId, parseBody, type LanguageId, type VercelRequest, type VercelResponse } from './_lib/core.js';

export default function handler(req: VercelRequest, res: VercelResponse) {
  allowCors(res);
  if (req.method === 'OPTIONS') return res.status(204).end();
  if (req.method !== 'POST') return res.status(405).json({ error: 'Use POST.' });
  const body = parseBody(req);
  const code = typeof body.code === 'string' ? body.code : '';
  const language = typeof body.language === 'string' ? body.language : 'auto';
  if (!code.trim()) return res.status(400).json({ error: 'Source code is required.' });
  const detection = language === 'auto' || !isValidLanguageId(language) ? detectLanguage(code) : null;
  const resolved: LanguageId = detection ? detection.language : (language as LanguageId);
  res.status(200).json({ language: resolved, detection, analysis: analyzeCode(code, resolved) });
}
