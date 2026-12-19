import { Router } from 'express';
import { resolveActiveAIProvider } from '../config.js';
import { getActiveExecutionBackend } from '../services/executor.js';
import { repository } from '../storage/repository.js';
import { LANGUAGE_LIST } from '../services/languages.js';
import { DEMO_SAMPLES } from '../services/demoData.js';

export const healthRouter = Router();

healthRouter.get('/health', async (_req, res) => {
  const ai = resolveActiveAIProvider();
  const execution = await getActiveExecutionBackend();

  res.json({
    status: 'ok',
    service: 'CodeVerse API',
    timestamp: new Date().toISOString(),
    ai: {
      configured: ai.provider !== 'none',
      provider: ai.provider,
      model: ai.model || null,
    },
    execution: {
      available: execution.backend !== 'unavailable',
      backend: execution.backend,
      reason: execution.reason || null,
    },
    storage: {
      backend: repository.getStorageBackend(),
    },
  });
});

healthRouter.get('/languages', (_req, res) => {
  res.json({ languages: LANGUAGE_LIST });
});

healthRouter.get('/samples', (_req, res) => {
  res.json({ samples: DEMO_SAMPLES });
});
