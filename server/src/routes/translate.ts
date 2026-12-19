import { Router } from 'express';
import { z } from 'zod';
import { LANGUAGE_IDS, isValidLanguageId, type LanguageId } from '../services/languages.js';
import { detectLanguage } from '../services/detector.js';
import { analyzeCode } from '../services/analyzer.js';
import { translateWithAI, AIProviderError } from '../services/aiProvider.js';
import { validateTranslatedCode } from '../services/validator.js';
import { findDemoTranslation } from '../services/demoData.js';
import { optionalAuth, type AuthenticatedRequest } from '../middleware/auth.js';
import { repository } from '../storage/repository.js';

export const translateRouter = Router();

const detectSchema = z.object({
  code: z.string().min(1, 'Source code is required').max(100_000),
});

const analyzeSchema = z.object({
  code: z.string().min(1, 'Source code is required').max(100_000),
  language: z.string().default('auto'),
});

const translateSchema = z.object({
  sourceCode: z.string().trim().min(1, 'Source code cannot be empty').max(100_000),
  sourceLanguage: z.string().default('auto'),
  targetLanguage: z.string().refine((v) => isValidLanguageId(v), {
    message: `Target language must be one of: ${LANGUAGE_IDS.join(', ')}`,
  }),
  mode: z.enum(['logic', 'native', 'optimized']).default('native'),
  demoMode: z.boolean().optional().default(false),
  saveToHistory: z.boolean().optional().default(true),
  title: z.string().trim().max(140).optional(),
});

translateRouter.post('/detect', (req, res, next) => {
  try {
    const { code } = detectSchema.parse(req.body);
    const detection = detectLanguage(code);
    res.json(detection);
  } catch (err) {
    next(err);
  }
});

translateRouter.post('/analyze', (req, res, next) => {
  try {
    const { code, language } = analyzeSchema.parse(req.body);
    let resolvedLang: LanguageId;
    let detection = null;

    if (language === 'auto' || !isValidLanguageId(language)) {
      detection = detectLanguage(code);
      resolvedLang = detection.language;
    } else {
      resolvedLang = language;
    }

    const analysis = analyzeCode(code, resolvedLang);
    res.json({ language: resolvedLang, detection, analysis });
  } catch (err) {
    next(err);
  }
});

translateRouter.post('/translate', optionalAuth, async (req: AuthenticatedRequest, res, next) => {
  try {
    const parsed = translateSchema.parse(req.body);
    const targetLanguage = parsed.targetLanguage as LanguageId;

    // STEP 2: Detect source language if auto
    const detection =
      parsed.sourceLanguage === 'auto' || !isValidLanguageId(parsed.sourceLanguage)
        ? detectLanguage(parsed.sourceCode)
        : null;

    const sourceLanguage: LanguageId = detection
      ? detection.language
      : (parsed.sourceLanguage as LanguageId);

    // STEP 3-5: Static analysis, IR & flowchart generation
    const analysis = analyzeCode(parsed.sourceCode, sourceLanguage);

    // Same-language check
    if (sourceLanguage === targetLanguage && !parsed.demoMode && parsed.mode === 'logic') {
      const validation = validateTranslatedCode(parsed.sourceCode, targetLanguage);
      res.json({
        sourceLanguage,
        targetLanguage,
        detection,
        mode: parsed.mode,
        translatedCode: parsed.sourceCode,
        explanation: 'Source and target languages are identical; returned the original code unchanged under Logic Preservation mode.',
        keyChanges: ['No cross-language syntax translation required.'],
        complexityNotes: '',
        behaviorNotes: 'Exact identity translation.',
        suggestedTests: [],
        analysis,
        validation,
        provider: 'identity',
        model: null,
        isDemo: false,
        verificationStatus: 'unverified',
        pipelineSteps: [
          'Received source code',
          `Detected language: ${sourceLanguage}`,
          'Analyzed program structure & IR',
          'Identity check (same language)',
          'Validated code structure',
        ],
      });
      return;
    }

    // Explicit opt-in Demo Mode (NEVER pretends to be a live AI result)
    if (parsed.demoMode) {
      const demo = findDemoTranslation(parsed.sourceCode, sourceLanguage, targetLanguage, parsed.mode);
      if (!demo) {
        res.status(400).json({
          error:
            'Demo Mode only supports built-in sample programs. Load one of the sample programs, or configure an AI API key in .env to translate custom code.',
          code: 'DEMO_SAMPLE_NOT_FOUND',
          analysis,
          detection,
          sourceLanguage,
        });
        return;
      }

      const validation = validateTranslatedCode(demo.translatedCode, targetLanguage);
      let savedRecordId: string | undefined;

      if (req.user && parsed.saveToHistory) {
        const rec = await repository.createTranslation({
          userId: req.user.sub,
          title: parsed.title || `${demo.matchedSample?.title || 'Demo'} (${sourceLanguage} → ${targetLanguage})`,
          sourceLanguage,
          targetLanguage,
          sourceCode: parsed.sourceCode,
          translatedCode: demo.translatedCode,
          mode: parsed.mode,
          provider: 'demo-reference',
          isDemo: true,
          verificationStatus: 'unverified',
          explanation: demo.explanation,
          tags: ['demo', sourceLanguage, targetLanguage],
          saved: true,
        });
        savedRecordId = rec.id;
      }

      res.json({
        id: savedRecordId,
        sourceLanguage,
        targetLanguage,
        detection,
        mode: parsed.mode,
        translatedCode: demo.translatedCode,
        explanation: demo.explanation,
        keyChanges: demo.keyChanges,
        complexityNotes: demo.complexityNotes,
        behaviorNotes: demo.behaviorNotes,
        suggestedTests: demo.suggestedTests,
        analysis,
        validation,
        provider: 'demo-reference',
        model: null,
        isDemo: true,
        verificationStatus: 'unverified',
        pipelineSteps: [
          'Received source code',
          `Resolved source language: ${sourceLanguage}`,
          `Analyzed code via ${analysis.parserUsed}`,
          'Generated intermediate representation & flowchart',
          'Loaded explicit Demo Mode reference translation',
          'Validated generated code structure',
        ],
      });
      return;
    }

    // STEP 6: Live AI Translation
    const aiResult = await translateWithAI({
      sourceCode: parsed.sourceCode,
      sourceLanguage,
      targetLanguage,
      mode: parsed.mode,
      staticAnalysis: analysis,
    });

    // STEP 7: Validate generated target code
    const validation = validateTranslatedCode(aiResult.translatedCode, targetLanguage);

    let savedRecordId: string | undefined;
    if (req.user && parsed.saveToHistory) {
      const rec = await repository.createTranslation({
        userId: req.user.sub,
        title: parsed.title || `${sourceLanguage.toUpperCase()} → ${targetLanguage.toUpperCase()} Translation`,
        sourceLanguage,
        targetLanguage,
        sourceCode: parsed.sourceCode,
        translatedCode: aiResult.translatedCode,
        mode: parsed.mode,
        provider: aiResult.provider,
        isDemo: false,
        verificationStatus: 'unverified',
        explanation: aiResult.explanation,
        tags: [sourceLanguage, targetLanguage, parsed.mode],
        saved: true,
      });
      savedRecordId = rec.id;
    }

    res.json({
      id: savedRecordId,
      sourceLanguage,
      targetLanguage,
      detection,
      mode: parsed.mode,
      translatedCode: aiResult.translatedCode,
      explanation: aiResult.explanation,
      keyChanges: aiResult.keyChanges,
      complexityNotes: aiResult.complexityNotes,
      behaviorNotes: aiResult.behaviorNotes,
      suggestedTests: aiResult.suggestedTests,
      analysis,
      validation,
      provider: aiResult.provider,
      model: aiResult.model,
      isDemo: false,
      verificationStatus: 'unverified',
      pipelineSteps: [
        'Received source code',
        `Resolved source language: ${sourceLanguage}`,
        `Analyzed code via ${analysis.parserUsed}`,
        'Generated intermediate representation & flowchart',
        `Translated via ${aiResult.provider} (${aiResult.model})`,
        `Validated generated code (${validation.checksPerformed.join(', ')})`,
      ],
    });
  } catch (err) {
    if (err instanceof AIProviderError) {
      next(err);
      return;
    }
    next(err);
  }
});
