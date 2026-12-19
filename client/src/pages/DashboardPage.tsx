import React, { useEffect, useState, useCallback } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Search, Trash2, ArrowUpRight, Plus, Loader2 } from 'lucide-react';
import { Navbar } from '../components/Navbar';
import { Footer } from '../components/Footer';
import { useAuth } from '../context/AuthContext';
import { api } from '../services/api';
import { LANGUAGES, getLanguageName } from '../data/languages';
import type { TranslationRecord, TranslationStats } from '../types';

export const DashboardPage: React.FC = () => {
  const { user, loading: authLoading } = useAuth();
  const navigate = useNavigate();

  const [translations, setTranslations] = useState<TranslationRecord[]>([]);
  const [stats, setStats] = useState<TranslationStats | null>(null);
  const [loading, setLoading] = useState(false);
  const [search, setSearch] = useState('');
  const [sourceFilter, setSourceFilter] = useState('');
  const [targetFilter, setTargetFilter] = useState('');

  const loadData = useCallback(async () => {
    if (!user) return;
    setLoading(true);
    try {
      const [listRes, statsRes] = await Promise.all([
        api.listTranslations({
          search: search || undefined,
          sourceLanguage: sourceFilter || undefined,
          targetLanguage: targetFilter || undefined,
        }),
        api.getStats(),
      ]);
      setTranslations(listRes.translations);
      setStats(statsRes);
    } catch {
      // Keep UI responsive
    } finally {
      setLoading(false);
    }
  }, [user, search, sourceFilter, targetFilter]);

  useEffect(() => {
    const timer = setTimeout(loadData, 200);
    return () => clearTimeout(timer);
  }, [loadData]);

  const handleDelete = async (id: string) => {
    try {
      await api.deleteTranslation(id);
      setTranslations((prev) => prev.filter((t) => t.id !== id));
      api.getStats().then(setStats).catch(() => {});
    } catch {
      // Ignore
    }
  };

  if (authLoading) {
    return (
      <div className="min-h-screen flex flex-col bg-[#FAFAFA] dark:bg-[#111111]">
        <Navbar />
        <div className="flex-1 flex items-center justify-center">
          <Loader2 className="w-4 h-4 animate-spin text-[#FF7849]" />
        </div>
      </div>
    );
  }

  if (!user) {
    return (
      <div className="min-h-screen flex flex-col bg-[#FAFAFA] dark:bg-[#111111] text-[#141414] dark:text-[#F5F5F5]">
        <Navbar />
        <main className="flex-1 flex items-center justify-center px-6 py-20">
          <div className="w-full max-w-md rounded-[6px] border border-[#E2E2E2] dark:border-[#303030] bg-[#FFFFFF] dark:bg-[#161616] p-7 space-y-4">
            <span className="font-mono text-[10.5px] uppercase tracking-[0.08em] text-[#FF7849]">
              Auth Required
            </span>
            <h1 className="text-xl font-semibold tracking-[-0.02em]">
              Sign in to access history
            </h1>
            <p className="text-[13px] text-[#666666] dark:text-[#929292] leading-relaxed">
              Saved translation projects, language usage stats, and verification records are scoped to your account.
            </p>
            <div className="flex flex-wrap gap-2 pt-2">
              <Link to="/auth" className="px-4 py-2 rounded-[4px] text-[12.5px] ide-btn-primary">
                Sign in / Create account
              </Link>
              <Link to="/translate" className="px-4 py-2 rounded-[4px] text-[12.5px] font-medium ide-btn-secondary">
                Open Workspace
              </Link>
            </div>
          </div>
        </main>
        <Footer />
      </div>
    );
  }

  const maxUsage = stats?.languageUsage[0]?.count || 1;

  return (
    <div className="min-h-screen flex flex-col bg-[#FAFAFA] dark:bg-[#111111] text-[#141414] dark:text-[#F5F5F5]">
      <Navbar />

      <main className="flex-1 max-w-6xl w-full mx-auto px-4 sm:px-6 py-8 space-y-6">
        {/* Page Header */}
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div className="space-y-1">
            <span className="font-mono text-[10.5px] uppercase tracking-[0.08em] text-[#FF7849]">
              Dashboard
            </span>
            <h1 className="text-2xl font-semibold tracking-[-0.025em]">
              {user.name}’s translation history
            </h1>
          </div>
          <Link
            to="/translate"
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-[4px] text-[12px] ide-btn-primary"
          >
            <Plus className="w-3.5 h-3.5" />
            New Translation
          </Link>
        </div>

        {/* Hairline Metrics Strip */}
        <div className="grid grid-cols-1 sm:grid-cols-3 border border-[#E2E2E2] dark:border-[#303030] rounded-[6px] divide-y sm:divide-y-0 sm:divide-x divide-[#E2E2E2] dark:divide-[#303030] bg-[#FFFFFF] dark:bg-[#161616]">
          <div className="p-4 flex items-baseline justify-between">
            <span className="font-mono text-[11px] uppercase tracking-wider text-[#666666] dark:text-[#929292]">
              Total
            </span>
            <span className="font-mono text-2xl font-semibold">{stats?.totalTranslations ?? 0}</span>
          </div>
          <div className="p-4 flex items-baseline justify-between">
            <span className="font-mono text-[11px] uppercase tracking-wider text-[#666666] dark:text-[#929292]">
              Verified
            </span>
            <span className="font-mono text-2xl font-semibold text-[#5BB98C]">
              {stats?.verifiedTranslations ?? 0}
            </span>
          </div>
          <div className="p-4 flex items-baseline justify-between">
            <span className="font-mono text-[11px] uppercase tracking-wider text-[#666666] dark:text-[#929292]">
              Saved
            </span>
            <span className="font-mono text-2xl font-semibold">{stats?.savedProjects ?? 0}</span>
          </div>
        </div>

        {/* Language Stats */}
        {stats && stats.languageUsage.length > 0 && (
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
            <div className="rounded-[6px] border border-[#E2E2E2] dark:border-[#303030] bg-[#FFFFFF] dark:bg-[#161616] p-4 space-y-3">
              <h2 className="font-mono text-[10.5px] uppercase tracking-[0.08em] text-[#666666] dark:text-[#929292]">
                Language Distribution
              </h2>
              <div className="space-y-2.5">
                {stats.languageUsage.slice(0, 5).map((item) => (
                  <div key={item.language} className="space-y-1">
                    <div className="flex items-center justify-between text-[12px]">
                      <span>{getLanguageName(item.language)}</span>
                      <span className="font-mono text-[#777777] dark:text-[#929292]">{item.count}</span>
                    </div>
                    <div className="h-[3px] bg-[#EAEAEA] dark:bg-[#262626]">
                      <div
                        className="h-full bg-[#FF7849]"
                        style={{ width: `${Math.round((item.count / maxUsage) * 100)}%` }}
                      />
                    </div>
                  </div>
                ))}
              </div>
            </div>

            <div className="rounded-[6px] border border-[#E2E2E2] dark:border-[#303030] bg-[#FFFFFF] dark:bg-[#161616] p-4 space-y-3">
              <h2 className="font-mono text-[10.5px] uppercase tracking-[0.08em] text-[#666666] dark:text-[#929292]">
                Top Language Pairs
              </h2>
              <div className="divide-y divide-[#EBEBEB] dark:divide-[#262626]">
                {stats.languagePairs.map((pair) => (
                  <div key={pair.pair} className="py-2 flex items-center justify-between font-mono text-[12px]">
                    <span>{pair.pair}</span>
                    <span className="text-[#FF7849]">{pair.count}×</span>
                  </div>
                ))}
              </div>
            </div>
          </div>
        )}

        {/* History Table */}
        <div className="rounded-[6px] border border-[#E2E2E2] dark:border-[#303030] bg-[#FFFFFF] dark:bg-[#161616] overflow-hidden">
          <div className="px-4 py-3 border-b border-[#E2E2E2] dark:border-[#303030] bg-[#F4F4F4] dark:bg-[#141414] flex flex-wrap items-center justify-between gap-3">
            <span className="font-mono text-[11px] uppercase tracking-[0.08em] text-[#666666] dark:text-[#929292]">
              Saved Projects ({translations.length})
            </span>

            <div className="flex flex-wrap items-center gap-2">
              <div className="relative">
                <Search className="w-3.5 h-3.5 text-[#777777] absolute left-2.5 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  placeholder="Filter by title or code..."
                  className="pl-8 pr-3 py-1 rounded-[4px] text-[12px] bg-white dark:bg-[#101010] border border-[#DCDCDC] dark:border-[#303030] outline-none focus:border-[#FF7849] w-48 sm:w-56"
                />
              </div>
              <select
                value={sourceFilter}
                onChange={(e) => setSourceFilter(e.target.value)}
                className="px-2 py-1 rounded-[4px] text-[12px] bg-white dark:bg-[#101010] border border-[#DCDCDC] dark:border-[#303030] outline-none"
              >
                <option value="">All source</option>
                {LANGUAGES.map((l) => (
                  <option key={l.id} value={l.id}>{l.name}</option>
                ))}
              </select>
              <select
                value={targetFilter}
                onChange={(e) => setTargetFilter(e.target.value)}
                className="px-2 py-1 rounded-[4px] text-[12px] bg-white dark:bg-[#101010] border border-[#DCDCDC] dark:border-[#303030] outline-none"
              >
                <option value="">All target</option>
                {LANGUAGES.map((l) => (
                  <option key={l.id} value={l.id}>{l.name}</option>
                ))}
              </select>
            </div>
          </div>

          {loading ? (
            <div className="py-12 flex justify-center">
              <Loader2 className="w-4 h-4 animate-spin text-[#FF7849]" />
            </div>
          ) : translations.length === 0 ? (
            <div className="py-14 px-6 text-center space-y-2">
              <p className="text-[13px] font-medium">No matching translations</p>
              <p className="text-[12px] text-[#666666] dark:text-[#929292]">
                Save a translation from the workspace to see it indexed here.
              </p>
              <Link
                to="/translate"
                className="inline-block mt-2 px-3.5 py-1.5 rounded-[4px] text-[12px] ide-btn-primary"
              >
                Open Workspace
              </Link>
            </div>
          ) : (
            <div className="divide-y divide-[#EBEBEB] dark:divide-[#262626]">
              {translations.map((item) => (
                <div
                  key={item.id}
                  className="px-4 py-3 flex flex-wrap items-center justify-between gap-3 hover:bg-[#FAFAFA] dark:hover:bg-[#1B1B1B] transition-colors"
                >
                  <div className="min-w-0 flex-1 space-y-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="text-[13px] font-medium truncate">{item.title}</span>
                      <span className="font-mono text-[10.5px] text-[#FF7849]">
                        {getLanguageName(item.sourceLanguage)} → {getLanguageName(item.targetLanguage)}
                      </span>
                      <span className="font-mono text-[10px] uppercase text-[#777777] dark:text-[#6E6E6E]">
                        {item.mode}
                      </span>
                      {item.isDemo && (
                        <span className="px-1.5 py-0.5 rounded-[2px] border border-[#D8A35D]/40 font-mono text-[9.5px] text-[#D8A35D]">
                          DEMO
                        </span>
                      )}
                      {item.verificationStatus === 'verified' && (
                        <span className="px-1.5 py-0.5 rounded-[2px] border border-[#5BB98C]/40 font-mono text-[9.5px] text-[#5BB98C]">
                          VERIFIED
                        </span>
                      )}
                    </div>
                    <p className="font-mono text-[11px] text-[#666666] dark:text-[#8A8A8A] truncate max-w-2xl">
                      {item.sourceCode.replace(/\s+/g, ' ').slice(0, 110)}
                    </p>
                  </div>

                  <div className="flex items-center gap-2 shrink-0">
                    <span className="font-mono text-[10.5px] text-[#777777] dark:text-[#6E6E6E] hidden sm:inline">
                      {new Date(item.createdAt).toLocaleDateString()}
                    </span>
                    <button
                      type="button"
                      onClick={() => navigate(`/translate?id=${encodeURIComponent(item.id)}`)}
                      className="inline-flex items-center gap-1 px-2.5 py-1 rounded-[4px] text-[11.5px] font-medium ide-btn-secondary"
                    >
                      Open
                      <ArrowUpRight className="w-3 h-3" />
                    </button>
                    <button
                      type="button"
                      onClick={() => handleDelete(item.id)}
                      title="Delete"
                      className="p-1.5 rounded-[4px] text-[#777777] hover:text-[#E06C75] hover:bg-[#E06C75]/10 transition-colors"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </main>

      <Footer />
    </div>
  );
};
