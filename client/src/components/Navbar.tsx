import React, { useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { Moon, Sun, LogOut, Menu, X } from 'lucide-react';
import { Logo } from './Logo';
import { useTheme } from '../context/ThemeContext';
import { useAuth } from '../context/AuthContext';

export const Navbar: React.FC = () => {
  const { theme, toggleTheme } = useTheme();
  const { user, logout } = useAuth();
  const location = useLocation();
  const navigate = useNavigate();
  const [mobileOpen, setMobileOpen] = useState(false);

  const isActive = (path: string) => location.pathname === path;

  const handleLogout = async () => {
    await logout();
    navigate('/');
    setMobileOpen(false);
  };

  return (
    <header className="sticky top-0 z-40 h-12 w-full bg-[#FAFAFA] dark:bg-[#111111] border-b border-[#E2E2E2] dark:border-[#303030]">
      <div className="max-w-[1600px] mx-auto h-full px-4 sm:px-5 flex items-center justify-between gap-4">
        <div className="flex items-center gap-6 min-w-0">
          <Link to="/" className="shrink-0 hover:opacity-85 transition-opacity">
            <Logo />
          </Link>

          <nav className="hidden lg:flex items-center gap-1 whitespace-nowrap">
            <Link
              to="/translate"
              className={`px-2.5 py-1 rounded-[4px] text-[12px] font-medium whitespace-nowrap transition-colors ${
                isActive('/translate')
                  ? 'bg-[#EAEAEA] dark:bg-[#1B1B1B] text-[#141414] dark:text-[#F5F5F5]'
                  : 'text-[#666666] dark:text-[#929292] hover:text-[#141414] dark:hover:text-[#F5F5F5]'
              }`}
            >
              Workspace
            </Link>
            <Link
              to="/dashboard"
              className={`px-2.5 py-1 rounded-[4px] text-[12px] font-medium whitespace-nowrap transition-colors ${
                isActive('/dashboard')
                  ? 'bg-[#EAEAEA] dark:bg-[#1B1B1B] text-[#141414] dark:text-[#F5F5F5]'
                  : 'text-[#666666] dark:text-[#929292] hover:text-[#141414] dark:hover:text-[#F5F5F5]'
              }`}
            >
              History
            </Link>
            {location.pathname === '/' && (
              <>
                <a
                  href="#features"
                  className="px-2.5 py-1 rounded-[4px] text-[12px] font-medium whitespace-nowrap text-[#666666] dark:text-[#929292] hover:text-[#141414] dark:hover:text-[#F5F5F5] transition-colors"
                >
                  Capabilities
                </a>
                <a
                  href="#pipeline"
                  className="px-2.5 py-1 rounded-[4px] text-[12px] font-medium whitespace-nowrap text-[#666666] dark:text-[#929292] hover:text-[#141414] dark:hover:text-[#F5F5F5] transition-colors"
                >
                  Pipeline
                </a>
                <a
                  href="#faq"
                  className="px-2.5 py-1 rounded-[4px] text-[12px] font-medium whitespace-nowrap text-[#666666] dark:text-[#929292] hover:text-[#141414] dark:hover:text-[#F5F5F5] transition-colors"
                >
                  FAQ
                </a>
              </>
            )}
          </nav>
        </div>

        <div className="hidden lg:flex items-center gap-2 shrink-0 whitespace-nowrap">
          <button
            type="button"
            onClick={toggleTheme}
            aria-label="Toggle theme"
            className="w-7 h-7 rounded-[4px] flex items-center justify-center text-[#666666] dark:text-[#929292] hover:text-[#141414] dark:hover:text-[#F5F5F5] hover:bg-black/5 dark:hover:bg-[#1B1B1B] transition-colors"
          >
            {theme === 'dark' ? <Sun className="w-3.5 h-3.5" /> : <Moon className="w-3.5 h-3.5" />}
          </button>

          <div className="h-4 w-px bg-[#E2E2E2] dark:bg-[#303030] mx-0.5" />

          {user ? (
            <div className="flex items-center gap-1.5">
              <Link
                to="/profile"
                className="inline-flex items-center gap-2 px-2 py-1 rounded-[4px] text-[12px] font-medium text-[#141414] dark:text-[#F5F5F5] hover:bg-black/5 dark:hover:bg-[#1B1B1B] transition-colors"
              >
                <span className="w-5 h-5 rounded-[3px] bg-[#1B1B1B] border border-[#303030] text-[#FF7849] flex items-center justify-center text-[10px] font-mono font-semibold">
                  {user.name.slice(0, 1).toUpperCase()}
                </span>
                <span className="max-w-[110px] truncate">{user.name}</span>
              </Link>
              <button
                type="button"
                onClick={handleLogout}
                title="Sign out"
                className="w-7 h-7 rounded-[4px] flex items-center justify-center text-[#666666] dark:text-[#929292] hover:text-[#E06C75] hover:bg-[#E06C75]/10 transition-colors"
              >
                <LogOut className="w-3.5 h-3.5" />
              </button>
            </div>
          ) : (
            <div className="flex items-center gap-2">
              <Link
                to="/auth"
                className="px-2.5 py-1 rounded-[4px] text-[12px] font-medium text-[#666666] dark:text-[#929292] hover:text-[#141414] dark:hover:text-[#F5F5F5] transition-colors"
              >
                Sign in
              </Link>
              <Link
                to="/translate"
                className="px-3 py-1 rounded-[4px] text-[12px] ide-btn-primary"
              >
                Open Workspace
              </Link>
            </div>
          )}
        </div>

        {/* Mobile menu trigger */}
        <div className="flex lg:hidden items-center gap-1">
          <button
            type="button"
            onClick={toggleTheme}
            aria-label="Toggle theme"
            className="w-8 h-8 rounded-[4px] flex items-center justify-center text-[#666666] dark:text-[#929292]"
          >
            {theme === 'dark' ? <Sun className="w-4 h-4" /> : <Moon className="w-4 h-4" />}
          </button>
          <button
            type="button"
            onClick={() => setMobileOpen((o) => !o)}
            aria-label="Toggle menu"
            className="w-8 h-8 rounded-[4px] flex items-center justify-center text-[#141414] dark:text-[#F5F5F5]"
          >
            {mobileOpen ? <X className="w-4 h-4" /> : <Menu className="w-4 h-4" />}
          </button>
        </div>
      </div>

      {mobileOpen && (
        <div className="lg:hidden border-b border-[#E2E2E2] dark:border-[#303030] bg-[#FAFAFA] dark:bg-[#161616] px-4 py-3 space-y-1">
          <Link to="/translate" onClick={() => setMobileOpen(false)} className="block px-3 py-2 rounded-[4px] text-sm font-medium text-[#141414] dark:text-[#F5F5F5] hover:bg-black/5 dark:hover:bg-[#1B1B1B]">
            Workspace
          </Link>
          <Link to="/dashboard" onClick={() => setMobileOpen(false)} className="block px-3 py-2 rounded-[4px] text-sm font-medium text-[#141414] dark:text-[#F5F5F5] hover:bg-black/5 dark:hover:bg-[#1B1B1B]">
            History & Dashboard
          </Link>
          {user ? (
            <>
              <Link to="/profile" onClick={() => setMobileOpen(false)} className="block px-3 py-2 rounded-[4px] text-sm font-medium text-[#141414] dark:text-[#F5F5F5] hover:bg-black/5 dark:hover:bg-[#1B1B1B]">
                Profile ({user.name})
              </Link>
              <button type="button" onClick={handleLogout} className="w-full text-left px-3 py-2 rounded-[4px] text-sm font-medium text-[#E06C75] hover:bg-[#E06C75]/10">
                Sign out
              </button>
            </>
          ) : (
            <Link to="/auth" onClick={() => setMobileOpen(false)} className="block text-center px-3 py-2 rounded-[4px] text-sm ide-btn-primary mt-2">
              Sign in / Create Account
            </Link>
          )}
        </div>
      )}
    </header>
  );
};
