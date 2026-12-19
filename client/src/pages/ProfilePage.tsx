import React, { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { CheckCircle2, Loader2, LogOut } from 'lucide-react';
import { Navbar } from '../components/Navbar';
import { useAuth } from '../context/AuthContext';
import { useTheme } from '../context/ThemeContext';
import { LANGUAGES } from '../data/languages';
import { api } from '../services/api';
import type { HealthStatus } from '../types';

export const ProfilePage: React.FC = () => {
  const { user, updateProfile, logout } = useAuth();
  const { theme, setTheme } = useTheme();
  const navigate = useNavigate();

  const [name, setName] = useState(user?.name || '');
  const [defaultSourceLang, setDefaultSourceLang] = useState(user?.defaultSourceLang || 'auto');
  const [defaultTargetLang, setDefaultTargetLang] = useState(user?.defaultTargetLang || 'python');
  const [saving, setSaving] = useState(false);
  const [savedMsg, setSavedMsg] = useState('');
  const [health, setHealth] = useState<HealthStatus | null>(null);

  useEffect(() => {
    if (user) {
      setName(user.name);
      setDefaultSourceLang(user.defaultSourceLang);
      setDefaultTargetLang(user.defaultTargetLang);
    }
    api.health().then(setHealth).catch(() => {});
  }, [user]);

  if (!user) {
    return (
      <div className="min-h-screen flex flex-col bg-[#FAFAFA] dark:bg-[#111111] text-[#141414] dark:text-[#F5F5F5]">
        <Navbar />
        <main className="flex-1 flex items-center justify-center p-6">
          <div className="rounded-[6px] border border-[#E2E2E2] dark:border-[#303030] bg-[#FFFFFF] dark:bg-[#161616] p-6 text-center space-y-3">
            <p className="text-[13px]">Not signed in.</p>
            <Link to="/auth" className="inline-block px-4 py-1.5 rounded-[4px] text-[12px] ide-btn-primary">
              Sign in
            </Link>
          </div>
        </main>
      </div>
    );
  }

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    setSavedMsg('');
    try {
      await updateProfile({
        name,
        themePreference: theme,
        defaultSourceLang,
        defaultTargetLang,
      });
      setSavedMsg('Saved.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="min-h-screen flex flex-col bg-[#FAFAFA] dark:bg-[#111111] text-[#141414] dark:text-[#F5F5F5]">
      <Navbar />

      <main className="flex-1 max-w-2xl w-full mx-auto px-4 sm:px-6 py-10 space-y-6">
        <div className="flex items-end justify-between gap-4">
          <div className="space-y-1">
            <span className="font-mono text-[10.5px] uppercase tracking-[0.08em] text-[#FF7849]">
              Account
            </span>
            <h1 className="text-2xl font-semibold tracking-[-0.025em]">Preferences</h1>
            <p className="font-mono text-[12px] text-[#666666] dark:text-[#929292]">{user.email}</p>
          </div>
          <button
            type="button"
            onClick={async () => {
              await logout();
              navigate('/');
            }}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-[4px] text-[12px] border border-[#E06C75]/40 text-[#E06C75] hover:bg-[#E06C75]/10"
          >
            <LogOut className="w-3.5 h-3.5" />
            Sign out
          </button>
        </div>

        <form
          onSubmit={handleSave}
          className="rounded-[6px] border border-[#E2E2E2] dark:border-[#303030] bg-[#FFFFFF] dark:bg-[#161616] p-5 space-y-4"
        >
          <div className="space-y-1">
            <label className="font-mono text-[10.5px] uppercase tracking-wider text-[#666666] dark:text-[#929292]">
              Display Name
            </label>
            <input
              type="text"
              required
              minLength={2}
              value={name}
              onChange={(e) => setName(e.target.value)}
              className="w-full rounded-[4px] px-3 py-2 text-[13px] bg-white dark:bg-[#101010] border border-[#DCDCDC] dark:border-[#303030] outline-none focus:border-[#FF7849]"
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <div className="space-y-1">
              <label className="font-mono text-[10.5px] uppercase tracking-wider text-[#666666] dark:text-[#929292]">
                Theme
              </label>
              <select
                value={theme}
                onChange={(e) => setTheme(e.target.value as 'dark' | 'light')}
                className="w-full rounded-[4px] px-2.5 py-2 text-[12px] bg-white dark:bg-[#101010] border border-[#DCDCDC] dark:border-[#303030] outline-none"
              >
                <option value="dark">Dark</option>
                <option value="light">Light</option>
              </select>
            </div>

            <div className="space-y-1">
              <label className="font-mono text-[10.5px] uppercase tracking-wider text-[#666666] dark:text-[#929292]">
                Default Source
              </label>
              <select
                value={defaultSourceLang}
                onChange={(e) => setDefaultSourceLang(e.target.value)}
                className="w-full rounded-[4px] px-2.5 py-2 text-[12px] bg-white dark:bg-[#101010] border border-[#DCDCDC] dark:border-[#303030] outline-none"
              >
                <option value="auto">Auto Detect</option>
                {LANGUAGES.map((l) => (
                  <option key={l.id} value={l.id}>{l.name}</option>
                ))}
              </select>
            </div>

            <div className="space-y-1">
              <label className="font-mono text-[10.5px] uppercase tracking-wider text-[#666666] dark:text-[#929292]">
                Default Target
              </label>
              <select
                value={defaultTargetLang}
                onChange={(e) => setDefaultTargetLang(e.target.value)}
                className="w-full rounded-[4px] px-2.5 py-2 text-[12px] bg-white dark:bg-[#101010] border border-[#DCDCDC] dark:border-[#303030] outline-none"
              >
                {LANGUAGES.map((l) => (
                  <option key={l.id} value={l.id}>{l.name}</option>
                ))}
              </select>
            </div>
          </div>

          <div className="flex items-center gap-3 pt-1">
            <button
              type="submit"
              disabled={saving}
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-[4px] text-[12px] ide-btn-primary"
            >
              {saving && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
              Save Changes
            </button>
            {savedMsg && (
              <span className="inline-flex items-center gap-1 font-mono text-[11px] text-[#5BB98C]">
                <CheckCircle2 className="w-3.5 h-3.5" />
                {savedMsg}
              </span>
            )}
          </div>
        </form>

        {health && (
          <div className="rounded-[6px] border border-[#E2E2E2] dark:border-[#303030] bg-[#FFFFFF] dark:bg-[#161616] divide-y divide-[#EBEBEB] dark:divide-[#262626]">
            <div className="px-4 py-2.5 bg-[#F4F4F4] dark:bg-[#141414] font-mono text-[10.5px] uppercase tracking-[0.08em] text-[#666666] dark:text-[#929292]">
              Runtime Status
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-3 divide-y sm:divide-y-0 sm:divide-x divide-[#EBEBEB] dark:divide-[#262626] font-mono text-[11.5px]">
              <div className="p-3.5 space-y-0.5">
                <span className="text-[10px] text-[#777777] dark:text-[#6E6E6E] uppercase">AI Provider</span>
                <p className={health.ai.configured ? 'text-[#5BB98C]' : 'text-[#D8A35D]'}>
                  {health.ai.configured ? `${health.ai.provider}` : 'unconfigured'}
                </p>
              </div>
              <div className="p-3.5 space-y-0.5">
                <span className="text-[10px] text-[#777777] dark:text-[#6E6E6E] uppercase">Sandbox</span>
                <p className={health.execution.available ? 'text-[#5BB98C]' : 'text-[#D8A35D]'}>
                  {health.execution.backend}
                </p>
              </div>
              <div className="p-3.5 space-y-0.5">
                <span className="text-[10px] text-[#777777] dark:text-[#6E6E6E] uppercase">Storage</span>
                <p className="text-[#141414] dark:text-[#F5F5F5]">{health.storage.backend}</p>
              </div>
            </div>
          </div>
        )}
      </main>
    </div>
  );
};
