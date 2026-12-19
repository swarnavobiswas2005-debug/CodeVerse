import React from 'react';
import { Link } from 'react-router-dom';
import { Logo } from './Logo';

export const Footer: React.FC = () => {
  return (
    <footer className="border-t border-[#E2E2E2] dark:border-[#303030] bg-[#FAFAFA] dark:bg-[#111111]">
      <div className="max-w-6xl mx-auto px-6 py-8 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-6">
        <div className="flex flex-col sm:flex-row sm:items-center gap-3 sm:gap-5">
          <Logo size="sm" />
          <span className="hidden sm:inline text-[#303030]">/</span>
          <span className="text-[12px] text-[#666666] dark:text-[#929292]">
            Behavior-preserving translation · Isolated sandbox execution
          </span>
        </div>

        <div className="flex flex-wrap items-center gap-5 text-[12px] text-[#666666] dark:text-[#929292]">
          <Link to="/translate" className="hover:text-[#141414] dark:hover:text-[#F5F5F5] transition-colors">
            Workspace
          </Link>
          <Link to="/dashboard" className="hover:text-[#141414] dark:hover:text-[#F5F5F5] transition-colors">
            History
          </Link>
          <Link to="/auth" className="hover:text-[#141414] dark:hover:text-[#F5F5F5] transition-colors">
            Account
          </Link>
          <span className="hidden sm:inline text-[#E2E2E2] dark:text-[#303030]">|</span>
          <span>
            Made by{' '}
            <a
              href="https://swarnavo.co.in/"
              target="_blank"
              rel="noopener noreferrer"
              className="text-[#141414] dark:text-[#F5F5F5] hover:text-[#FF7849] underline decoration-[#DCDCDC] dark:decoration-[#3A3A3A] hover:decoration-[#FF7849] underline-offset-4 transition-colors font-medium"
            >
              Swarnavo Biswas
            </a>
          </span>
        </div>
      </div>
    </footer>
  );
};
