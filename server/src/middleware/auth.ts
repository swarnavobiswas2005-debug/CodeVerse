import type { Request, Response, NextFunction } from 'express';
import { verifyAuthToken, type JwtPayload } from '../services/security.js';

export interface AuthenticatedRequest extends Request {
  user?: JwtPayload;
}

function extractToken(req: Request): string | null {
  const header = req.headers.authorization;
  if (header && header.startsWith('Bearer ')) {
    return header.slice(7).trim();
  }
  return null;
}

export function requireAuth(req: AuthenticatedRequest, res: Response, next: NextFunction): void {
  const token = extractToken(req);
  if (!token) {
    res.status(401).json({ error: 'Authentication required.', code: 'UNAUTHORIZED' });
    return;
  }
  const payload = verifyAuthToken(token);
  if (!payload) {
    res.status(401).json({ error: 'Invalid or expired session token.', code: 'INVALID_TOKEN' });
    return;
  }
  req.user = payload;
  next();
}

export function optionalAuth(req: AuthenticatedRequest, _res: Response, next: NextFunction): void {
  const token = extractToken(req);
  if (token) {
    const payload = verifyAuthToken(token);
    if (payload) req.user = payload;
  }
  next();
}
