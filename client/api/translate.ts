import {
  allowCors,
  analyzeCode,
  callLLMTranslate,
  detectLanguage,
  findDemoTranslation,
  isValidLanguageId,
  parseBody,
  validateCode,
  type LanguageId,
  type TranslationMode,
  type VercelRequest,
  type VercelResponse,
} from './_lib/core.js';

export default async function handler(req: VercelRequest, res: VercelResponse) {
  allowCors(res);
  if (req.method === 'OPTIONS') return res.status(204).end();
  if (req.method !== 'POST') return res.status(405).json({ error: 'Use POST.' });

  const body = parseBody(req);
  const sourceCode = typeof body.sourceCode === 'string' ? body.sourceCode.trim() : '';
  const sourceLangRaw = typeof body.sourceLanguage === 'string' ? body.sourceLanguage : 'auto';
  const targetLangRaw = typeof body.targetLanguage === 'string' ? body.targetLanguage : 'python';
  const mode: TranslationMode =
    body.mode === 'logic' || body.mode === 'optimized' ? body.mode : 'native';
  const demoMode = Boolean(body.demoMode);

  if (!sourceCode) return res.status(400).json({ error: 'Source code cannot be empty.' });
  if (!isValidLanguageId(targetLangRaw)) return res.status(400).json({ error: 'Unsupported target language.' });

  const targetLanguage: LanguageId = targetLangRaw;
  const detection = sourceLangRaw === 'auto' || !isValidLanguageId(sourceLangRaw) ? detectLanguage(sourceCode) : null;
  const sourceLanguage: LanguageId = detection ? detection.language : (sourceLangRaw as LanguageId);
  const analysis = analyzeCode(sourceCode, sourceLanguage);

  if (demoMode) {
    const demo = findDemoTranslation(sourceCode, sourceLanguage, targetLanguage, mode);
    if (!demo) {
      return res.status(400).json({
        error: 'Demo Mode only supports built-in sample programs. Load a sample, or set GEMINI_API_KEY in Vercel Environment Variables to translate custom code.',
        code: 'DEMO_SAMPLE_NOT_FOUND',
        analysis,
        detection,
        sourceLanguage,
      });
    }
    const validation = validateCode(demo.translatedCode, targetLanguage);
    return res.status(200).json({
      sourceLanguage,
      targetLanguage,
      detection,
      mode,
      ...demo,
      analysis,
      validation,
      provider: 'demo-reference',
      model: null,
      isDemo: true,
      verificationStatus: 'unverified',
      pipelineSteps: ['Received source', `Resolved language: ${sourceLanguage}`, 'Analyzed structure & IR', 'Loaded Demo Mode sample', 'Validated syntax'],
    });
  }

  try {
    const ai = await callLLMTranslate({
      sourceCode,
      sourceLanguage,
      targetLanguage,
      mode,
      ir: analysis.intermediateRepresentation,
    });
    const validation = validateCode(ai.translatedCode, targetLanguage);
    return res.status(200).json({
      sourceLanguage,
      targetLanguage,
      detection,
      mode,
      ...ai,
      analysis,
      validation,
      isDemo: false,
      verificationStatus: 'unverified',
      pipelineSteps: ['Received source', `Resolved language: ${sourceLanguage}`, 'Analyzed structure & IR', `Translated via ${ai.provider} (${ai.model})`, 'Validated syntax'],
    });
  } catch (err) {
    const e = err as { message?: string; code?: string; statusCode?: number };
    return res.status(e.statusCode || 502).json({
      error: e.message || 'Translation failed.',
      code: e.code || 'AI_PROVIDER_ERROR',
    });
  }
}
