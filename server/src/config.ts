import dotenv from 'dotenv';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import crypto from 'node:crypto';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
dotenv.config({ path: path.resolve(__dirname, '../../.env') });
dotenv.config();

const rawJwtSecret = process.env.JWT_SECRET?.trim();
const isGeneratedSecret = !rawJwtSecret;
const jwtSecret = rawJwtSecret || crypto.randomBytes(32).toString('hex');

if (isGeneratedSecret) {
  console.warn(
    '[CodeVerse] JWT_SECRET not set in environment. Using an ephemeral secret for this process. Set JWT_SECRET in .env for persistent sessions.'
  );
}

export const config = {
  port: Number(process.env.PORT || 5000),
  nodeEnv: process.env.NODE_ENV || 'development',
  clientUrl: process.env.CLIENT_URL || 'http://localhost:5173',

  jwtSecret,
  jwtExpiresIn: process.env.JWT_EXPIRES_IN || '7d',
  isGeneratedSecret,

  mongodbUri: process.env.MONGODB_URI?.trim() || '',

  ai: {
    provider: (process.env.AI_PROVIDER || 'auto').toLowerCase(),
    geminiApiKey: process.env.GEMINI_API_KEY?.trim() || '',
    geminiModel: process.env.GEMINI_MODEL?.trim() || 'gemini-3.8-flash',
    openaiApiKey: process.env.OPENAI_API_KEY?.trim() || '',
    openaiModel: process.env.OPENAI_MODEL?.trim() || 'gpt-4o-mini',
    anthropicApiKey: process.env.ANTHROPIC_API_KEY?.trim() || '',
    anthropicModel: process.env.ANTHROPIC_MODEL?.trim() || 'claude-3-5-sonnet-20241022',
    customBaseUrl: process.env.LLM_BASE_URL?.trim() || '',
    customApiKey: process.env.LLM_API_KEY?.trim() || '',
    customModel: process.env.LLM_MODEL?.trim() || 'gpt-4o-mini',
  },

  execution: {
    mode: (process.env.EXECUTION_MODE || 'auto').toLowerCase(),
    timeoutMs: Math.min(Math.max(Number(process.env.EXECUTION_TIMEOUT_MS || 5000), 1000), 15000),
    memoryMb: Math.min(Math.max(Number(process.env.EXECUTION_MEMORY_MB || 128), 32), 512),
    cpuLimit: process.env.EXECUTION_CPU_LIMIT?.trim() || '0.5',
    pistonApiUrl: process.env.PISTON_API_URL?.trim().replace(/\/+$/, '') || '',
    pistonApiKey: process.env.PISTON_API_KEY?.trim() || '',
    judge0ApiUrl: process.env.JUDGE0_API_URL?.trim().replace(/\/+$/, '') || 'https://ce.judge0.com',
    judge0ApiKey: process.env.JUDGE0_API_KEY?.trim() || '',
    judge0ApiHost: process.env.JUDGE0_API_HOST?.trim() || '',
  },

  dataDir: path.resolve(__dirname, '../data'),
};

export type ActiveAIProvider = 'gemini' | 'openai' | 'anthropic' | 'openai-compatible' | 'none';

export function resolveActiveAIProvider(): { provider: ActiveAIProvider; model: string } {
  const pref = config.ai.provider;

  if (pref === 'none') return { provider: 'none', model: '' };

  if (pref === 'gemini' && config.ai.geminiApiKey) {
    return { provider: 'gemini', model: config.ai.geminiModel };
  }
  if (pref === 'openai' && config.ai.openaiApiKey) {
    return { provider: 'openai', model: config.ai.openaiModel };
  }
  if (pref === 'anthropic' && config.ai.anthropicApiKey) {
    return { provider: 'anthropic', model: config.ai.anthropicModel };
  }
  if (pref === 'openai-compatible' && config.ai.customBaseUrl) {
    return { provider: 'openai-compatible', model: config.ai.customModel };
  }

  if (pref === 'auto') {
    if (config.ai.geminiApiKey) return { provider: 'gemini', model: config.ai.geminiModel };
    if (config.ai.openaiApiKey) return { provider: 'openai', model: config.ai.openaiModel };
    if (config.ai.anthropicApiKey) return { provider: 'anthropic', model: config.ai.anthropicModel };
    if (config.ai.customBaseUrl) return { provider: 'openai-compatible', model: config.ai.customModel };
  }

  return { provider: 'none', model: '' };
}
