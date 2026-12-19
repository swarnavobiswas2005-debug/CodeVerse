import { allowCors, resolveAIProvider, resolveExecutionBackend, type VercelRequest, type VercelResponse } from './_lib/core.js';

export default function handler(req: VercelRequest, res: VercelResponse) {
  allowCors(res);
  if (req.method === 'OPTIONS') return res.status(204).end();
  const ai = resolveAIProvider();
  const execution = resolveExecutionBackend();
  res.status(200).json({
    status: 'ok',
    service: 'CodeVerse API',
    timestamp: new Date().toISOString(),
    ai: { configured: ai.provider !== 'none', provider: ai.provider, model: ai.model || null },
    execution: { available: execution.backend !== 'unavailable', backend: execution.backend, reason: execution.reason },
    storage: { backend: 'local-browser' },
  });
}
