import { Router } from 'express';
import { z } from 'zod';
import { isValidLanguageId, type LanguageId } from '../services/languages.js';
import { executeCode } from '../services/executor.js';
import { compareOutputs } from '../services/comparator.js';

export const executeRouter = Router();

const executeSchema = z.object({
  code: z.string().min(1, 'Code cannot be empty').max(100_000),
  language: z.string().refine((v) => isValidLanguageId(v), { message: 'Unsupported language' }),
  stdin: z.string().max(16_000).optional().default(''),
});

const compareSchema = z.object({
  sourceCode: z.string().min(1).max(100_000),
  sourceLanguage: z.string().refine((v) => isValidLanguageId(v), { message: 'Unsupported source language' }),
  targetCode: z.string().min(1).max(100_000),
  targetLanguage: z.string().refine((v) => isValidLanguageId(v), { message: 'Unsupported target language' }),
  testCases: z
    .array(
      z.object({
        label: z.string().max(80).default('Test Case'),
        stdin: z.string().max(16_000).default(''),
        expectedOutput: z.string().max(16_000).optional(),
      })
    )
    .min(1)
    .max(5),
});

executeRouter.post('/execute', async (req, res, next) => {
  try {
    const parsed = executeSchema.parse(req.body);
    const result = await executeCode({
      code: parsed.code,
      language: parsed.language as LanguageId,
      stdin: parsed.stdin,
    });
    res.json(result);
  } catch (err) {
    next(err);
  }
});

executeRouter.post('/compare', async (req, res, next) => {
  try {
    const parsed = compareSchema.parse(req.body);

    const results = [];
    let allEquivalent = true;
    let anySandboxUnavailable = false;
    let sandboxMessage: string | undefined;

    for (const tc of parsed.testCases) {
      const [sourceRun, targetRun] = await Promise.all([
        executeCode({
          code: parsed.sourceCode,
          language: parsed.sourceLanguage as LanguageId,
          stdin: tc.stdin,
        }),
        executeCode({
          code: parsed.targetCode,
          language: parsed.targetLanguage as LanguageId,
          stdin: tc.stdin,
        }),
      ]);

      if (sourceRun.status === 'sandbox_unavailable' || targetRun.status === 'sandbox_unavailable') {
        anySandboxUnavailable = true;
        sandboxMessage = sourceRun.message || targetRun.message;
        allEquivalent = false;
      }

      const comparison = compareOutputs(
        sourceRun.stdout,
        targetRun.stdout,
        sourceRun.success,
        targetRun.success
      );

      if (comparison.verdict !== 'equivalent' && comparison.verdict !== 'equivalent_formatted') {
        allEquivalent = false;
      }

      results.push({
        label: tc.label,
        stdin: tc.stdin,
        expectedOutput: tc.expectedOutput,
        sourceRun,
        targetRun,
        comparison,
      });
    }

    const verificationStatus = anySandboxUnavailable
      ? 'unverified'
      : allEquivalent
        ? 'verified'
        : results.some((r) => r.comparison.verdict === 'failed')
          ? 'failed'
          : 'different';

    res.json({
      verificationStatus,
      sandboxUnavailable: anySandboxUnavailable,
      sandboxMessage: sandboxMessage || null,
      results,
    });
  } catch (err) {
    next(err);
  }
});
