import type { LanguageId, TranslationMode, TranslationRecord, TranslationStats } from '../types';

const STORAGE_KEY = 'codeverse-history-v1';
const MAX_ITEMS = 100;

export function loadLocalHistory(): TranslationRecord[] {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? (parsed as TranslationRecord[]) : [];
  } catch {
    return [];
  }
}

function persistLocalHistory(items: TranslationRecord[]): void {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(items.slice(0, MAX_ITEMS)));
  } catch {
    // Ignore storage quota errors gracefully
  }
}

export function saveLocalTranslation(params: {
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
}): TranslationRecord {
  const now = new Date().toISOString();
  const record: TranslationRecord = {
    id: crypto.randomUUID(),
    userId: 'local',
    title: params.title,
    sourceLanguage: params.sourceLanguage,
    targetLanguage: params.targetLanguage,
    sourceCode: params.sourceCode,
    translatedCode: params.translatedCode,
    mode: params.mode,
    provider: params.provider,
    isDemo: params.isDemo,
    verificationStatus: params.verificationStatus,
    explanation: params.explanation,
    tags: params.tags || [params.sourceLanguage, params.targetLanguage, params.mode],
    sourceOutput: params.sourceOutput,
    targetOutput: params.targetOutput,
    saved: true,
    createdAt: now,
    updatedAt: now,
  };

  const current = loadLocalHistory();
  persistLocalHistory([record, ...current]);
  return record;
}

export function getLocalTranslation(id: string): TranslationRecord | null {
  return loadLocalHistory().find((t) => t.id === id) || null;
}

export function deleteLocalTranslation(id: string): void {
  const next = loadLocalHistory().filter((t) => t.id !== id);
  persistLocalHistory(next);
}

export function filterLocalHistory(filters: {
  search?: string;
  sourceLanguage?: string;
  targetLanguage?: string;
}): TranslationRecord[] {
  let items = loadLocalHistory();
  if (filters.sourceLanguage) {
    items = items.filter((t) => t.sourceLanguage === filters.sourceLanguage);
  }
  if (filters.targetLanguage) {
    items = items.filter((t) => t.targetLanguage === filters.targetLanguage);
  }
  if (filters.search?.trim()) {
    const q = filters.search.trim().toLowerCase();
    items = items.filter(
      (t) =>
        t.title.toLowerCase().includes(q) ||
        t.sourceCode.toLowerCase().includes(q) ||
        t.translatedCode.toLowerCase().includes(q) ||
        t.sourceLanguage.toLowerCase().includes(q) ||
        t.targetLanguage.toLowerCase().includes(q)
    );
  }
  return items;
}

export function computeLocalStats(): TranslationStats {
  const all = loadLocalHistory();
  const pairMap = new Map<string, number>();
  const langMap = new Map<string, number>();
  let verifiedTranslations = 0;

  for (const item of all) {
    if (item.verificationStatus === 'verified') verifiedTranslations++;
    const pair = `${item.sourceLanguage} → ${item.targetLanguage}`;
    pairMap.set(pair, (pairMap.get(pair) || 0) + 1);
    langMap.set(item.sourceLanguage, (langMap.get(item.sourceLanguage) || 0) + 1);
    langMap.set(item.targetLanguage, (langMap.get(item.targetLanguage) || 0) + 1);
  }

  return {
    totalTranslations: all.length,
    verifiedTranslations,
    savedProjects: all.length,
    languagePairs: [...pairMap.entries()]
      .map(([pair, count]) => ({ pair, count }))
      .sort((a, b) => b.count - a.count)
      .slice(0, 6),
    languageUsage: [...langMap.entries()]
      .map(([language, count]) => ({ language, count }))
      .sort((a, b) => b.count - a.count)
      .slice(0, 8),
  };
}
