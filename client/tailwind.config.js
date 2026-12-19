/** @type {import('tailwindcss').Config} */
export default {
  darkMode: 'class',
  content: ['./index.html', './src/**/*.{js,ts,jsx,tsx}'],
  theme: {
    extend: {
      fontFamily: {
        display: ['"JetBrains Mono"', 'ui-monospace', 'SFMono-Regular', 'Menlo', 'monospace'],
        sans: ['Inter', 'system-ui', '-apple-system', 'BlinkMacSystemFont', 'sans-serif'],
        mono: ['"JetBrains Mono"', 'ui-monospace', 'SFMono-Regular', 'Menlo', 'monospace'],
      },
      colors: {
        accent: {
          DEFAULT: '#FF7849',
          hover: '#F06535',
          soft: 'rgba(255, 120, 73, 0.10)',
          border: 'rgba(255, 120, 73, 0.30)',
        },
        ok: {
          DEFAULT: '#5BB98C',
          soft: 'rgba(91, 185, 140, 0.10)',
        },
        err: {
          DEFAULT: '#E06C75',
          soft: 'rgba(224, 108, 117, 0.10)',
        },
        warn: {
          DEFAULT: '#D8A35D',
          soft: 'rgba(216, 163, 93, 0.10)',
        },
        base: {
          DEFAULT: '#111111',
          secondary: '#161616',
          editor: '#101010',
          card: '#1B1B1B',
          hover: '#222222',
          border: '#303030',
          borderSubtle: '#232323',
        },
        ink: {
          DEFAULT: '#F5F5F5',
          muted: '#929292',
          dim: '#6E6E6E',
        },
      },
      borderRadius: {
        sm: '4px',
        DEFAULT: '6px',
        md: '6px',
        lg: '8px',
      },
    },
  },
  plugins: [],
};
