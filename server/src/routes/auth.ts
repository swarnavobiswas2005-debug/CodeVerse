import { Router } from 'express';
import { z } from 'zod';
import { repository } from '../storage/repository.js';
import { hashPassword, verifyPassword, signAuthToken } from '../services/security.js';
import { requireAuth, type AuthenticatedRequest } from '../middleware/auth.js';

export const authRouter = Router();

const signupSchema = z.object({
  name: z.string().trim().min(2, 'Name must be at least 2 characters').max(80),
  email: z.string().trim().email('Enter a valid email address'),
  password: z.string().min(6, 'Password must be at least 6 characters').max(128),
});

const loginSchema = z.object({
  email: z.string().trim().email('Enter a valid email address'),
  password: z.string().min(1, 'Password is required'),
});

const profileUpdateSchema = z.object({
  name: z.string().trim().min(2).max(80).optional(),
  themePreference: z.enum(['dark', 'light']).optional(),
  defaultSourceLang: z.string().min(2).max(20).optional(),
  defaultTargetLang: z.string().min(2).max(20).optional(),
});

function sanitizeUser(u: {
  id: string;
  name: string;
  email: string;
  themePreference: 'dark' | 'light';
  defaultSourceLang: string;
  defaultTargetLang: string;
  createdAt: string;
}) {
  return {
    id: u.id,
    name: u.name,
    email: u.email,
    themePreference: u.themePreference,
    defaultSourceLang: u.defaultSourceLang,
    defaultTargetLang: u.defaultTargetLang,
    createdAt: u.createdAt,
  };
}

authRouter.post('/signup', async (req, res, next) => {
  try {
    const parsed = signupSchema.parse(req.body);
    const existing = await repository.findUserByEmail(parsed.email);
    if (existing) {
      res.status(409).json({ error: 'An account with this email already exists.', code: 'EMAIL_EXISTS' });
      return;
    }

    const passwordHash = hashPassword(parsed.password);
    const user = await repository.createUser({
      name: parsed.name,
      email: parsed.email,
      passwordHash,
    });

    const token = signAuthToken({ sub: user.id, email: user.email, name: user.name });
    res.status(201).json({ token, user: sanitizeUser(user) });
  } catch (err) {
    next(err);
  }
});

authRouter.post('/login', async (req, res, next) => {
  try {
    const parsed = loginSchema.parse(req.body);
    const user = await repository.findUserByEmail(parsed.email);
    if (!user || !verifyPassword(parsed.password, user.passwordHash)) {
      res.status(401).json({ error: 'Invalid email or password.', code: 'INVALID_CREDENTIALS' });
      return;
    }

    const token = signAuthToken({ sub: user.id, email: user.email, name: user.name });
    res.json({ token, user: sanitizeUser(user) });
  } catch (err) {
    next(err);
  }
});

authRouter.post('/logout', (_req, res) => {
  // Stateless JWT logout (client clears token)
  res.json({ success: true });
});

authRouter.get('/me', requireAuth, async (req: AuthenticatedRequest, res, next) => {
  try {
    const user = await repository.findUserById(req.user!.sub);
    if (!user) {
      res.status(404).json({ error: 'User not found.', code: 'NOT_FOUND' });
      return;
    }
    res.json({ user: sanitizeUser(user) });
  } catch (err) {
    next(err);
  }
});

authRouter.patch('/me', requireAuth, async (req: AuthenticatedRequest, res, next) => {
  try {
    const patch = profileUpdateSchema.parse(req.body);
    const updated = await repository.updateUser(req.user!.sub, patch);
    if (!updated) {
      res.status(404).json({ error: 'User not found.', code: 'NOT_FOUND' });
      return;
    }
    res.json({ user: sanitizeUser(updated) });
  } catch (err) {
    next(err);
  }
});
