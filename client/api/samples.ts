import { allowCors, DEMO_SAMPLES, type VercelRequest, type VercelResponse } from './_lib/core.js';

export default function handler(req: VercelRequest, res: VercelResponse) {
  allowCors(res);
  if (req.method === 'OPTIONS') return res.status(204).end();
  res.status(200).json({ samples: DEMO_SAMPLES });
}
