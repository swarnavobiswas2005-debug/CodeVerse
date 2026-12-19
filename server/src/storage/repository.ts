import crypto from 'node:crypto';
import fs from 'node:fs/promises';
import path from 'node:path';
import mongoose from 'mongoose';
import { config } from '../config.js';
import { UserModel } from '../models/User.js';
import { TranslationModel } from '../models/Translation.js';

export interface UserRecord {
  id: string;
  name: string;
  email: string;
  passwordHash: string;
  themePreference: 'dark' | 'light';
  defaultSourceLang: string;
  defaultTargetLang: string;
  createdAt: string;
  updatedAt: string;
}

export interface TranslationRecord {
  id: string;
  userId: string;
  title: string;
  sourceLanguage: string;
  targetLanguage: string;
  sourceCode: string;
  translatedCode: string;
  mode: 'logic' | 'native' | 'optimized';
  provider: string;
  isDemo: boolean;
  verificationStatus: 'verified' | 'unverified' | 'different' | 'failed';
  explanation: string;
  tags: string[];
  sourceOutput?: string;
  targetOutput?: string;
  saved: boolean;
  createdAt: string;
  updatedAt: string;
}

export type StorageBackend = 'mongodb' | 'local-file';

interface LocalStoreData {
  users: UserRecord[];
  translations: TranslationRecord[];
}

class RepositoryManager {
  private backend: StorageBackend = 'local-file';
  private localFilePath: string;
  private initialized = false;
  private memoryStore: LocalStoreData = { users: [], translations: [] };

  constructor() {
    this.localFilePath = path.join(config.dataDir, 'codeverse-store.json');
  }

  getStorageBackend(): StorageBackend {
    return this.backend;
  }

  async init(): Promise<void> {
    if (this.initialized) return;
    this.initialized = true;

    if (config.mongodbUri) {
      try {
        await mongoose.connect(config.mongodbUri, {
          serverSelectionTimeoutMS: 2500,
        });
        this.backend = 'mongodb';
        console.log('[CodeVerse] Connected to MongoDB.');
        return;
      } catch (err) {
        console.warn(
          `[CodeVerse] MongoDB unavailable (${err instanceof Error ? err.message : 'connection error'}). Falling back to local JSON store at server/data/codeverse-store.json.`
        );
      }
    }

    this.backend = 'local-file';
    await this.loadLocalStore();
  }

  private async loadLocalStore(): Promise<void> {
    try {
      await fs.mkdir(config.dataDir, { recursive: true });
      const raw = await fs.readFile(this.localFilePath, 'utf8');
      this.memoryStore = JSON.parse(raw) as LocalStoreData;
    } catch {
      this.memoryStore = { users: [], translations: [] };
      await this.persistLocalStore();
    }
  }

  private async persistLocalStore(): Promise<void> {
    await fs.mkdir(config.dataDir, { recursive: true });
    await fs.writeFile(this.localFilePath, JSON.stringify(this.memoryStore, null, 2), 'utf8');
  }

  // ---- Users ----

  async findUserByEmail(email: string): Promise<UserRecord | null> {
    const norm = email.toLowerCase().trim();
    if (this.backend === 'mongodb') {
      const doc = await UserModel.findOne({ email: norm }).lean<Record<string, unknown>>();
      return doc ? this.mapUser(doc) : null;
    }
    return this.memoryStore.users.find((u) => u.email === norm) || null;
  }

  async findUserById(id: string): Promise<UserRecord | null> {
    if (this.backend === 'mongodb') {
      if (!mongoose.Types.ObjectId.isValid(id)) return null;
      const doc = await UserModel.findById(id).lean<Record<string, unknown>>();
      return doc ? this.mapUser(doc) : null;
    }
    return this.memoryStore.users.find((u) => u.id === id) || null;
  }

  async createUser(data: { name: string; email: string; passwordHash: string }): Promise<UserRecord> {
    const now = new Date().toISOString();
    const normEmail = data.email.toLowerCase().trim();
    if (this.backend === 'mongodb') {
      const doc = await UserModel.create({
        name: data.name.trim(),
        email: normEmail,
        passwordHash: data.passwordHash,
      });
      return this.mapUser(doc.toObject() as unknown as Record<string, unknown>);
    }
    const record: UserRecord = {
      id: crypto.randomUUID(),
      name: data.name.trim(),
      email: normEmail,
      passwordHash: data.passwordHash,
      themePreference: 'dark',
      defaultSourceLang: 'auto',
      defaultTargetLang: 'python',
      createdAt: now,
      updatedAt: now,
    };
    this.memoryStore.users.push(record);
    await this.persistLocalStore();
    return record;
  }

  async updateUser(
    id: string,
    patch: Partial<Pick<UserRecord, 'name' | 'themePreference' | 'defaultSourceLang' | 'defaultTargetLang'>>
  ): Promise<UserRecord | null> {
    if (this.backend === 'mongodb') {
      if (!mongoose.Types.ObjectId.isValid(id)) return null;
      const doc = await UserModel.findByIdAndUpdate(id, { $set: patch }, { new: true }).lean<Record<string, unknown>>();
      return doc ? this.mapUser(doc) : null;
    }
    const user = this.memoryStore.users.find((u) => u.id === id);
    if (!user) return null;
    Object.assign(user, patch, { updatedAt: new Date().toISOString() });
    await this.persistLocalStore();
    return user;
  }

  // ---- Translations ----

  async createTranslation(
    data: Omit<TranslationRecord, 'id' | 'createdAt' | 'updatedAt'>
  ): Promise<TranslationRecord> {
    const now = new Date().toISOString();
    if (this.backend === 'mongodb') {
      const doc = await TranslationModel.create(data);
      return this.mapTranslation(doc.toObject() as unknown as Record<string, unknown>);
    }
    const record: TranslationRecord = {
      ...data,
      id: crypto.randomUUID(),
      createdAt: now,
      updatedAt: now,
    };
    this.memoryStore.translations.unshift(record);
    await this.persistLocalStore();
    return record;
  }

  async listTranslations(
    userId: string,
    filters?: { search?: string; sourceLanguage?: string; targetLanguage?: string; limit?: number }
  ): Promise<TranslationRecord[]> {
    const limit = Math.min(filters?.limit ?? 100, 200);
    if (this.backend === 'mongodb') {
      const query: Record<string, unknown> = { userId };
      if (filters?.sourceLanguage) query.sourceLanguage = filters.sourceLanguage;
      if (filters?.targetLanguage) query.targetLanguage = filters.targetLanguage;
      if (filters?.search?.trim()) {
        const rx = new RegExp(filters.search.trim().replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), 'i');
        query.$or = [{ title: rx }, { sourceCode: rx }, { translatedCode: rx }, { explanation: rx }];
      }
      const docs = await TranslationModel.find(query)
        .sort({ createdAt: -1 })
        .limit(limit)
        .lean<Array<Record<string, unknown>>>();
      return docs.map((d) => this.mapTranslation(d));
    }

    let items = this.memoryStore.translations.filter((t) => t.userId === userId);
    if (filters?.sourceLanguage) items = items.filter((t) => t.sourceLanguage === filters.sourceLanguage);
    if (filters?.targetLanguage) items = items.filter((t) => t.targetLanguage === filters.targetLanguage);
    if (filters?.search?.trim()) {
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
    return items.slice(0, limit);
  }

  async getTranslationById(userId: string, id: string): Promise<TranslationRecord | null> {
    if (this.backend === 'mongodb') {
      if (!mongoose.Types.ObjectId.isValid(id)) return null;
      const doc = await TranslationModel.findOne({ _id: id, userId }).lean<Record<string, unknown>>();
      return doc ? this.mapTranslation(doc) : null;
    }
    return this.memoryStore.translations.find((t) => t.id === id && t.userId === userId) || null;
  }

  async deleteTranslation(userId: string, id: string): Promise<boolean> {
    if (this.backend === 'mongodb') {
      if (!mongoose.Types.ObjectId.isValid(id)) return false;
      const res = await TranslationModel.deleteOne({ _id: id, userId });
      return (res.deletedCount ?? 0) > 0;
    }
    const idx = this.memoryStore.translations.findIndex((t) => t.id === id && t.userId === userId);
    if (idx === -1) return false;
    this.memoryStore.translations.splice(idx, 1);
    await this.persistLocalStore();
    return true;
  }

  async getStats(userId: string): Promise<{
    totalTranslations: number;
    verifiedTranslations: number;
    savedProjects: number;
    languagePairs: Array<{ pair: string; count: number }>;
    languageUsage: Array<{ language: string; count: number }>;
  }> {
    const all = await this.listTranslations(userId, { limit: 200 });
    const pairMap = new Map<string, number>();
    const langMap = new Map<string, number>();
    let verifiedTranslations = 0;
    let savedProjects = 0;

    for (const item of all) {
      if (item.verificationStatus === 'verified') verifiedTranslations++;
      if (item.saved) savedProjects++;
      const pair = `${item.sourceLanguage} → ${item.targetLanguage}`;
      pairMap.set(pair, (pairMap.get(pair) || 0) + 1);
      langMap.set(item.sourceLanguage, (langMap.get(item.sourceLanguage) || 0) + 1);
      langMap.set(item.targetLanguage, (langMap.get(item.targetLanguage) || 0) + 1);
    }

    return {
      totalTranslations: all.length,
      verifiedTranslations,
      savedProjects,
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

  private mapUser(doc: Record<string, unknown>): UserRecord {
    return {
      id: String(doc._id),
      name: String(doc.name),
      email: String(doc.email),
      passwordHash: String(doc.passwordHash),
      themePreference: doc.themePreference === 'light' ? 'light' : 'dark',
      defaultSourceLang: String(doc.defaultSourceLang || 'auto'),
      defaultTargetLang: String(doc.defaultTargetLang || 'python'),
      createdAt: doc.createdAt instanceof Date ? doc.createdAt.toISOString() : String(doc.createdAt),
      updatedAt: doc.updatedAt instanceof Date ? doc.updatedAt.toISOString() : String(doc.updatedAt),
    };
  }

  private mapTranslation(doc: Record<string, unknown>): TranslationRecord {
    return {
      id: String(doc._id),
      userId: String(doc.userId),
      title: String(doc.title),
      sourceLanguage: String(doc.sourceLanguage),
      targetLanguage: String(doc.targetLanguage),
      sourceCode: String(doc.sourceCode),
      translatedCode: String(doc.translatedCode),
      mode: (doc.mode as TranslationRecord['mode']) || 'native',
      provider: String(doc.provider || 'unknown'),
      isDemo: Boolean(doc.isDemo),
      verificationStatus: (doc.verificationStatus as TranslationRecord['verificationStatus']) || 'unverified',
      explanation: String(doc.explanation || ''),
      tags: Array.isArray(doc.tags) ? doc.tags.map(String) : [],
      sourceOutput: typeof doc.sourceOutput === 'string' ? doc.sourceOutput : undefined,
      targetOutput: typeof doc.targetOutput === 'string' ? doc.targetOutput : undefined,
      saved: Boolean(doc.saved ?? true),
      createdAt: doc.createdAt instanceof Date ? doc.createdAt.toISOString() : String(doc.createdAt),
      updatedAt: doc.updatedAt instanceof Date ? doc.updatedAt.toISOString() : String(doc.updatedAt),
    };
  }
}

export const repository = new RepositoryManager();
