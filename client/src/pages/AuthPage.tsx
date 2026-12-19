import React, { useState } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { Loader2, AlertCircle, ArrowRight } from 'lucide-react';
import { Navbar } from '../components/Navbar';
import { Logo } from '../components/Logo';
import { useAuth } from '../context/AuthContext';

export const AuthPage: React.FC = () => {
  const { login, signup } = useAuth();
  const navigate = useNavigate();

  const [mode, setMode] = useState<'login' | 'signup'>('login');
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setLoading(true);
    try {
      if (mode === 'signup') {
        await signup(name, email, password);
      } else {
        await login(email, password);
      }
      navigate('/dashboard');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Authentication failed.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen flex flex-col bg-[#FAFAFA] dark:bg-[#111111] text-[#141414] dark:text-[#F5F5F5]">
      <Navbar />

      <main className="flex-1 flex items-center justify-center px-4 py-14">
        <div className="w-full max-w-[380px] space-y-6">
          <div className="space-y-2">
            <Logo size="md" />
            <h1 className="text-xl font-semibold tracking-[-0.02em] pt-2">
              {mode === 'login' ? 'Sign in to your workspace' : 'Create a developer account'}
            </h1>
            <p className="text-[12.5px] text-[#666666] dark:text-[#929292]">
              Optional. Only needed if you want to save and search past translations.
            </p>
          </div>

          <div className="rounded-[6px] border border-[#E2E2E2] dark:border-[#303030] bg-[#FFFFFF] dark:bg-[#161616] overflow-hidden">
            <div className="grid grid-cols-2 border-b border-[#E2E2E2] dark:border-[#303030] bg-[#F4F4F4] dark:bg-[#141414]">
              <button
                type="button"
                onClick={() => {
                  setMode('login');
                  setError('');
                }}
                className={`py-2.5 text-[12px] font-medium border-b-2 transition-colors ${
                  mode === 'login'
                    ? 'border-[#FF7849] text-[#141414] dark:text-[#F5F5F5] bg-[#FFFFFF] dark:bg-[#1B1B1B]'
                    : 'border-transparent text-[#666666] dark:text-[#929292]'
                }`}
              >
                Sign in
              </button>
              <button
                type="button"
                onClick={() => {
                  setMode('signup');
                  setError('');
                }}
                className={`py-2.5 text-[12px] font-medium border-b-2 transition-colors ${
                  mode === 'signup'
                    ? 'border-[#FF7849] text-[#141414] dark:text-[#F5F5F5] bg-[#FFFFFF] dark:bg-[#1B1B1B]'
                    : 'border-transparent text-[#666666] dark:text-[#929292]'
                }`}
              >
                Create account
              </button>
            </div>

            <form onSubmit={handleSubmit} className="p-5 space-y-4">
              {error && (
                <div className="rounded-[4px] border border-[#E06C75]/40 bg-[#E06C75]/10 px-3 py-2 flex items-center gap-2 text-[12px] text-[#8B2B33] dark:text-[#EC8F96]">
                  <AlertCircle className="w-3.5 h-3.5 shrink-0" />
                  <span>{error}</span>
                </div>
              )}

              {mode === 'signup' && (
                <div className="space-y-1">
                  <label className="font-mono text-[10.5px] uppercase tracking-wider text-[#666666] dark:text-[#929292]">
                    Name
                  </label>
                  <input
                    type="text"
                    required
                    minLength={2}
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    placeholder="Ada Lovelace"
                    className="w-full rounded-[4px] px-3 py-2 text-[13px] bg-white dark:bg-[#101010] border border-[#DCDCDC] dark:border-[#303030] outline-none focus:border-[#FF7849] transition-colors"
                  />
                </div>
              )}

              <div className="space-y-1">
                <label className="font-mono text-[10.5px] uppercase tracking-wider text-[#666666] dark:text-[#929292]">
                  Email
                </label>
                <input
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="dev@company.com"
                  className="w-full rounded-[4px] px-3 py-2 text-[13px] bg-white dark:bg-[#101010] border border-[#DCDCDC] dark:border-[#303030] outline-none focus:border-[#FF7849] transition-colors"
                />
              </div>

              <div className="space-y-1">
                <label className="font-mono text-[10.5px] uppercase tracking-wider text-[#666666] dark:text-[#929292]">
                  Password
                </label>
                <input
                  type="password"
                  required
                  minLength={6}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="Min. 6 characters"
                  className="w-full rounded-[4px] px-3 py-2 text-[13px] bg-white dark:bg-[#101010] border border-[#DCDCDC] dark:border-[#303030] outline-none focus:border-[#FF7849] transition-colors"
                />
              </div>

              <button
                type="submit"
                disabled={loading}
                className="w-full inline-flex items-center justify-center gap-2 py-2 rounded-[4px] text-[13px] ide-btn-primary disabled:opacity-60"
              >
                {loading && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
                {mode === 'login' ? 'Sign in' : 'Create account'}
                <ArrowRight className="w-3.5 h-3.5" />
              </button>
            </form>

            <div className="px-5 py-2.5 border-t border-[#EBEBEB] dark:border-[#262626] bg-[#FAFAFA] dark:bg-[#141414] font-mono text-[10px] text-[#777777] dark:text-[#6E6E6E]">
              scrypt hash · JWT session auth
            </div>
          </div>

          <p className="text-[12px] text-[#666666] dark:text-[#929292]">
            Or continue directly to the{' '}
            <Link to="/translate" className="text-[#FF7849] hover:underline font-medium">
              workspace without signing in
            </Link>
            .
          </p>
        </div>
      </main>
    </div>
  );
};
