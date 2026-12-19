import React from 'react';

interface LogoProps {
  size?: 'sm' | 'md' | 'lg';
  showText?: boolean;
}

export const Logo: React.FC<LogoProps> = ({ size = 'md', showText = true }) => {
  const iconSize = size === 'sm' ? 'w-5 h-5' : size === 'lg' ? 'w-8 h-8' : 'w-6 h-6';
  const textSize = size === 'sm' ? 'text-[13px]' : size === 'lg' ? 'text-lg' : 'text-[14px]';

  return (
    <span className="inline-flex items-center gap-2 select-none">
      <span
        className={`${iconSize} rounded-[4px] bg-[#141414] dark:bg-[#1B1B1B] border border-[#303030] flex items-center justify-center`}
      >
        <svg viewBox="0 0 20 20" className="w-[65%] h-[65%]" fill="none" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round">
          <path d="M6.5 6L3 10l3.5 4" stroke="#F5F5F5" />
          <path d="M13.5 6L17 10l-3.5 4" stroke="#F5F5F5" />
          <path d="M11.4 4.5l-2.8 11" stroke="#FF7849" />
        </svg>
      </span>
      {showText && (
        <span className={`${textSize} font-mono font-semibold tracking-[-0.03em] text-[#141414] dark:text-[#F5F5F5]`}>
          codeverse
        </span>
      )}
    </span>
  );
};
