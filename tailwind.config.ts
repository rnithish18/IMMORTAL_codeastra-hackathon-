import type { Config } from 'tailwindcss';

const config: Config = {
  darkMode: 'class',
  content: ['./index.html', './src/**/*.{ts,tsx}'],
  theme: {
    extend: {
      fontFamily: {
        display: ['"Fraunces"', 'Georgia', 'serif'],
        sans: ['"Inter"', 'system-ui', '-apple-system', 'sans-serif'],
        mono: ['"JetBrains Mono"', 'ui-monospace', 'SFMono-Regular', 'monospace'],
      },
      colors: {
        desk: {
          bg: 'var(--bg-desk)',
          surface: 'var(--bg-surface)',
          paper: 'var(--bg-paper)',
          muted: 'var(--bg-muted)',
          border: 'var(--border-hairline)',
          ink: 'var(--text-ink)',
          secondary: 'var(--text-secondary)',
          tertiary: 'var(--text-tertiary)',
        },
        brand: {
          DEFAULT: 'var(--brand-primary)',
          hover: 'var(--brand-primary-hover)',
          soft: 'var(--brand-soft)',
        },
        confirmed: {
          text: 'var(--confirmed-text)',
          bg: 'var(--confirmed-bg)',
          border: 'var(--confirmed-border)',
        },
        unclear: {
          text: 'var(--unclear-text)',
          bg: 'var(--unclear-bg)',
          border: 'var(--unclear-border)',
        },
        missing: {
          text: 'var(--missing-text)',
          bg: 'var(--missing-bg)',
          border: 'var(--missing-border)',
        },
      },
    },
  },
  plugins: [],
};

export default config;
