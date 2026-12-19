import React, { useState } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { Moon, Sun, Menu, X } from 'lucide-react';
import { Logo } from './Logo';
import { useTheme } from '../context/ThemeContext';

export const Navbar: React.FC = () => {
  const { theme, toggleTheme } = useTheme();
  const location = useLocation();
  const [mobileOpen, setMobileOpen] = useState(false);

  const isActive = (path: string) => location.pathname === path;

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

          <Link
            to="/translate"
            className="px-3 py-1 rounded-[4px] font-mono text-[11.5px] ide-btn-primary"
          >
            Open Workspace
          </Link>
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
            History
          </Link>
          <Link to="/translate" onClick={() => setMobileOpen(false)} className="block text-center px-3 py-2 rounded-[4px] text-sm ide-btn-primary mt-2">
            Open Workspace
          </Link>
        </div>
      )}
    </header>
  );
};
