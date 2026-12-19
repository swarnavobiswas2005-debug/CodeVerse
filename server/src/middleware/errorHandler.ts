import type { Request, Response, NextFunction } from 'express';
import { ZodError } from 'zod';
import { AIProviderError } from '../services/aiProvider.js';

export function errorHandler(err: unknown, _req: Request, res: Response, _next: NextFunction): void {
  if (err instanceof ZodError) {
    res.status(400).json({
      error: 'Validation failed.',
      code: 'VALIDATION_ERROR',
      details: err.errors.map((e) => ({ field: e.path.join('.'), message: e.message })),
    });
    return;
  }

  if (err instanceof AIProviderError) {
    res.status(err.statusCode).json({
      error: err.message,
      code: err.code,
    });
    return;
  }

  const message = err instanceof Error ? err.message : 'Internal server error.';
  console.error('[CodeVerse Server Error]', err);
  res.status(500).json({
    error: message,
    code: 'INTERNAL_ERROR',
  });
}
