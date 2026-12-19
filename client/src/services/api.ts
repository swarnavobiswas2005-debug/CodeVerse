import type {
  CodeAnalysis,
  CompareResponse,
  DemoSample,
  DetectionResult,
  ExecutionResult,
  HealthStatus,
  LanguageId,
  TranslateResponse,
  TranslationMode,
  TranslationRecord,
  TranslationStats,
  User,
} from '../types';

const API_BASE = import.meta.env.VITE_API_URL || '/api';
const TOKEN_KEY = 'codeverse-token';

export class ApiError extends Error {
  status: number;
  code?: string;
  data?: unknown;

  constructor(message: string, status: number, code?: string, data?: unknown) {
    super(message);
    this.status = status;
    this.code = code;
    this.data = data;
  }
}

export function getStoredToken(): string | null {
  return localStorage.getItem(TOKEN_KEY);
}

export function setStoredToken(token: string | null): void {
  if (token) localStorage.setItem(TOKEN_KEY, token);
  else localStorage.removeItem(TOKEN_KEY);
}

async function request<T>(endpoint: string, options: RequestInit = {}): Promise<T> {
  const token = getStoredToken();
  const headers: Record<string, string> = {
    'Content-Type': 'application/json',
    ...((options.headers as Record<string, string>) || {}),
  };
  if (token) headers.Authorization = `Bearer ${token}`;

  const res = await fetch(`${API_BASE}${endpoint}`, {
    ...options,
    headers,
  });

  const contentType = res.headers.get('content-type') || '';
  const text = await res.text();
  let json: Record<string, unknown> = {};
  if (text) {
    try {
      json = JSON.parse(text) as Record<string, unknown>;
    } catch {
      if (res.ok && !contentType.includes('application/json')) {
        throw new ApiError(
          'Backend API is unreachable at this URL (received HTML instead of JSON). Configure VITE_API_URL to your deployed backend server.',
          503,
          'API_UNREACHABLE'
        );
      }
      json = { error: text };
    }
  }

  if (!res.ok) {
    throw new ApiError(
      typeof json.error === 'string' ? json.error : `Request failed (${res.status})`,
      res.status,
      typeof json.code === 'string' ? json.code : undefined,
      json
    );
  }

  return json as T;
}

export const api = {
  health: () => request<HealthStatus>('/health'),
  getSamples: () => request<{ samples: DemoSample[] }>('/samples'),

  detect: (code: string) =>
    request<DetectionResult>('/detect', {
      method: 'POST',
      body: JSON.stringify({ code }),
    }),

  analyze: (code: string, language: string) =>
    request<{ language: LanguageId; detection: DetectionResult | null; analysis: CodeAnalysis }>('/analyze', {
      method: 'POST',
      body: JSON.stringify({ code, language }),
    }),

  translate: (payload: {
    sourceCode: string;
    sourceLanguage: string;
    targetLanguage: LanguageId;
    mode: TranslationMode;
    demoMode?: boolean;
    saveToHistory?: boolean;
    title?: string;
  }) =>
    request<TranslateResponse>('/translate', {
      method: 'POST',
      body: JSON.stringify(payload),
    }),

  execute: (payload: { code: string; language: LanguageId; stdin?: string }) =>
    request<ExecutionResult>('/execute', {
      method: 'POST',
      body: JSON.stringify(payload),
    }),

  compare: (payload: {
    sourceCode: string;
    sourceLanguage: LanguageId;
    targetCode: string;
    targetLanguage: LanguageId;
    testCases: Array<{ label: string; stdin: string; expectedOutput?: string }>;
  }) =>
    request<CompareResponse>('/compare', {
      method: 'POST',
      body: JSON.stringify(payload),
    }),

  // Auth
  signup: (payload: { name: string; email: string; password: string }) =>
    request<{ token: string; user: User }>('/auth/signup', {
      method: 'POST',
      body: JSON.stringify(payload),
    }),

  login: (payload: { email: string; password: string }) =>
    request<{ token: string; user: User }>('/auth/login', {
      method: 'POST',
      body: JSON.stringify(payload),
    }),

  logout: () =>
    request<{ success: boolean }>('/auth/logout', { method: 'POST' }),

  me: () => request<{ user: User }>('/auth/me'),

  updateMe: (patch: Partial<Pick<User, 'name' | 'themePreference' | 'defaultSourceLang' | 'defaultTargetLang'>>) =>
    request<{ user: User }>('/auth/me', {
      method: 'PATCH',
      body: JSON.stringify(patch),
    }),

  // History / Translations
  listTranslations: (params?: { search?: string; sourceLanguage?: string; targetLanguage?: string; limit?: number }) => {
    const qs = new URLSearchParams();
    if (params?.search) qs.set('search', params.search);
    if (params?.sourceLanguage) qs.set('sourceLanguage', params.sourceLanguage);
    if (params?.targetLanguage) qs.set('targetLanguage', params.targetLanguage);
    if (params?.limit) qs.set('limit', String(params.limit));
    const query = qs.toString();
    return request<{ translations: TranslationRecord[] }>(`/translations${query ? `?${query}` : ''}`);
  },

  getTranslation: (id: string) =>
    request<{ translation: TranslationRecord }>(`/translations/${encodeURIComponent(id)}`),

  saveTranslation: (payload: {
    title: string;
    sourceLanguage: LanguageId;
    targetLanguage: LanguageId;
    sourceCode: string;
    translatedCode: string;
    mode: TranslationMode;
    provider: string;
    isDemo: boolean;
    verificationStatus: 'verified' | 'unverified' | 'different' | 'failed';
    explanation: string;
    tags?: string[];
    sourceOutput?: string;
    targetOutput?: string;
  }) =>
    request<{ translation: TranslationRecord }>('/translations', {
      method: 'POST',
      body: JSON.stringify(payload),
    }),

  deleteTranslation: (id: string) =>
    request<{ success: boolean }>(`/translations/${encodeURIComponent(id)}`, {
      method: 'DELETE',
    }),

  getStats: () => request<TranslationStats>('/translations/stats'),
};
