import { Router } from 'express';
import { z } from 'zod';
import { requireAuth, type AuthenticatedRequest } from '../middleware/auth.js';
import { repository } from '../storage/repository.js';

export const translationsRouter = Router();

translationsRouter.use(requireAuth);

const createSchema = z.object({
  title: z.string().trim().min(1).max(140),
  sourceLanguage: z.string().min(1),
  targetLanguage: z.string().min(1),
  sourceCode: z.string().min(1).max(100_000),
  translatedCode: z.string().min(1).max(100_000),
  mode: z.enum(['logic', 'native', 'optimized']).default('native'),
  provider: z.string().default('manual'),
  isDemo: z.boolean().default(false),
  verificationStatus: z.enum(['verified', 'unverified', 'different', 'failed']).default('unverified'),
  explanation: z.string().default(''),
  tags: z.array(z.string()).default([]),
  sourceOutput: z.string().optional(),
  targetOutput: z.string().optional(),
});

translationsRouter.get('/stats', async (req: AuthenticatedRequest, res, next) => {
  try {
    const stats = await repository.getStats(req.user!.sub);
    res.json(stats);
  } catch (err) {
    next(err);
  }
});

translationsRouter.get('/', async (req: AuthenticatedRequest, res, next) => {
  try {
    const search = typeof req.query.search === 'string' ? req.query.search : undefined;
    const sourceLanguage = typeof req.query.sourceLanguage === 'string' ? req.query.sourceLanguage : undefined;
    const targetLanguage = typeof req.query.targetLanguage === 'string' ? req.query.targetLanguage : undefined;
    const limit = typeof req.query.limit === 'string' ? Number(req.query.limit) : undefined;

    const items = await repository.listTranslations(req.user!.sub, {
      search,
      sourceLanguage,
      targetLanguage,
      limit: Number.isFinite(limit) ? limit : undefined,
    });
    res.json({ translations: items });
  } catch (err) {
    next(err);
  }
});

translationsRouter.get('/:id', async (req: AuthenticatedRequest, res, next) => {
  try {
    const id = String(req.params.id);
    const item = await repository.getTranslationById(req.user!.sub, id);
    if (!item) {
      res.status(404).json({ error: 'Translation not found.', code: 'NOT_FOUND' });
      return;
    }
    res.json({ translation: item });
  } catch (err) {
    next(err);
  }
});

translationsRouter.post('/', async (req: AuthenticatedRequest, res, next) => {
  try {
    const parsed = createSchema.parse(req.body);
    const record = await repository.createTranslation({
      ...parsed,
      userId: req.user!.sub,
      saved: true,
    });
    res.status(201).json({ translation: record });
  } catch (err) {
    next(err);
  }
});

translationsRouter.delete('/:id', async (req: AuthenticatedRequest, res, next) => {
  try {
    const id = String(req.params.id);
    const deleted = await repository.deleteTranslation(req.user!.sub, id);
    if (!deleted) {
      res.status(404).json({ error: 'Translation not found.', code: 'NOT_FOUND' });
      return;
    }
    res.json({ success: true });
  } catch (err) {
    next(err);
  }
});
