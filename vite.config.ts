import type { Plugin } from 'vite';
import { defineConfig } from 'vitest/config';
import react from '@vitejs/plugin-react';

function preloadCriticalFontPlugin(): Plugin {
  return {
    name: 'briefready-preload-critical-font',
    enforce: 'post',
    transformIndexHtml(html, ctx) {
      if (!ctx.bundle) return html;
      const base = process.env.VITE_BASE_PATH || '/';
      const interWoff2 = Object.keys(ctx.bundle).find((fileName) =>
        /assets\/inter-latin-400-normal-.*\.woff2$/.test(fileName),
      );
      if (!interWoff2) return html;
      const href = `${base.endsWith('/') ? base : `${base}/`}${interWoff2}`;
      const tag = `    <link rel="preload" as="font" type="font/woff2" crossorigin href="${href}" />`;
      return html.replace('</head>', `${tag}\n  </head>`);
    },
  };
}

export default defineConfig({
  base: process.env.VITE_BASE_PATH || '/',
  plugins: [react(), preloadCriticalFontPlugin()],
  test: {
    environment: 'jsdom',
    globals: true,
    testTimeout: 30000,
    maxWorkers: 2,
    setupFiles: ['./src/tests/setup.ts'],
    include: ['src/tests/**/*.test.{ts,tsx}'],
  },
});
