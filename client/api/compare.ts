import { allowCors, compareOutputs, isValidLanguageId, parseBody, runInSandbox, type LanguageId, type VercelRequest, type VercelResponse } from './_lib/core.js';

export default async function handler(req: VercelRequest, res: VercelResponse) {
  allowCors(res);
  if (req.method === 'OPTIONS') return res.status(204).end();
  if (req.method !== 'POST') return res.status(405).json({ error: 'Use POST.' });
  const body = parseBody(req);
  const sourceCode = typeof body.sourceCode === 'string' ? body.sourceCode : '';
  const targetCode = typeof body.targetCode === 'string' ? body.targetCode : '';
  const sourceLang = typeof body.sourceLanguage === 'string' ? body.sourceLanguage : '';
  const targetLang = typeof body.targetLanguage === 'string' ? body.targetLanguage : '';
  const testCases = Array.isArray(body.testCases) ? (body.testCases as Array<{ label?: string; stdin?: string; expectedOutput?: string }>) : [];
  if (!sourceCode || !targetCode || !isValidLanguageId(sourceLang) || !isValidLanguageId(targetLang) || testCases.length === 0) {
    return res.status(400).json({ error: 'sourceCode, targetCode, languages, and testCases are required.' });
  }

  const results = [];
  let allEq = true;
  let sandboxUnavailable = false;
  let sandboxMessage: string | null = null;

  for (const tc of testCases.slice(0, 5)) {
    const [sourceRun, targetRun] = await Promise.all([
      runInSandbox(sourceCode, sourceLang as LanguageId, tc.stdin || ''),
      runInSandbox(targetCode, targetLang as LanguageId, tc.stdin || ''),
    ]);
    if (sourceRun.status === 'sandbox_unavailable' || targetRun.status === 'sandbox_unavailable') {
      sandboxUnavailable = true;
      sandboxMessage = sourceRun.message || targetRun.message || null;
      allEq = false;
    }
    const comparison = compareOutputs(sourceRun.stdout, targetRun.stdout, sourceRun.success, targetRun.success);
    if (comparison.verdict !== 'equivalent' && comparison.verdict !== 'equivalent_formatted') allEq = false;
    results.push({ label: tc.label || 'Test Case', stdin: tc.stdin || '', expectedOutput: tc.expectedOutput, sourceRun, targetRun, comparison });
  }

  const verificationStatus = sandboxUnavailable ? 'unverified' : allEq ? 'verified' : results.some((r) => r.comparison.verdict === 'failed') ? 'failed' : 'different';
  res.status(200).json({ verificationStatus, sandboxUnavailable, sandboxMessage, results });
}
