import express from 'express';
import cors from 'cors';
import helmet from 'helmet';
import rateLimit from 'express-rate-limit';
import { config, resolveActiveAIProvider } from './config.js';
import { repository } from './storage/repository.js';
import { getActiveExecutionBackend } from './services/executor.js';
import { healthRouter } from './routes/health.js';
import { authRouter } from './routes/auth.js';
import { translateRouter } from './routes/translate.js';
import { executeRouter } from './routes/execute.js';
import { translationsRouter } from './routes/translations.js';
import { errorHandler } from './middleware/errorHandler.js';

async function bootstrap() {
  await repository.init();

  const app = express();

  app.use(helmet({ crossOriginResourcePolicy: { policy: 'cross-origin' } }));
  app.use(
    cors({
      origin: config.clientUrl === '*' ? true : [config.clientUrl, 'http://localhost:5173', 'http://127.0.0.1:5173'],
      credentials: true,
    })
  );
  app.use(express.json({ limit: '512kb' }));

  const limiter = rateLimit({
    windowMs: 60 * 1000,
    max: 120,
    standardHeaders: true,
    legacyHeaders: false,
    message: { error: 'Too many requests. Please slow down.', code: 'RATE_LIMITED' },
  });
  app.use('/api', limiter);

  app.use('/api', healthRouter);
  app.use('/api/auth', authRouter);
  app.use('/api', translateRouter);
  app.use('/api', executeRouter);
  app.use('/api/translations', translationsRouter);

  app.use('/api/*', (_req, res) => {
    res.status(404).json({ error: 'API endpoint not found.', code: 'NOT_FOUND' });
  });

  app.use(errorHandler);

  app.listen(config.port, async () => {
    const ai = resolveActiveAIProvider();
    const exec = await getActiveExecutionBackend();
    console.log(`\n  CodeVerse API running at http://localhost:${config.port}`);
    console.log(`  Storage:   ${repository.getStorageBackend()}`);
    console.log(`  AI Engine: ${ai.provider !== 'none' ? `${ai.provider} (${ai.model})` : 'not configured (explicit Demo Mode available)'}`);
    console.log(`  Sandbox:   ${exec.backend}${exec.reason ? ' — see /api/health' : ''}\n`);
  });
}

bootstrap().catch((err) => {
  console.error('[CodeVerse] Fatal startup error:', err);
  process.exit(1);
});
