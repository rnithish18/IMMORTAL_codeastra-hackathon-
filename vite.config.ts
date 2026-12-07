import type { Plugin } from 'vite';
import { defineConfig } from 'vitest/config';
import react from '@vitejs/plugin-react';
import { VitePWA } from 'vite-plugin-pwa';
import { visualizer } from 'rollup-plugin-visualizer';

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
      if (html.includes('<link rel="stylesheet"')) {
        return html.replace('<link rel="stylesheet"', `${tag}\n    <link rel="stylesheet"`);
      }
      return html.replace('</head>', `${tag}\n  </head>`);
    },
  };
}

export default defineConfig({
  base: process.env.VITE_BASE_PATH || '/',
  plugins: [
    react(),
    VitePWA({
      registerType: 'prompt',
      includeAssets: ['favicon.svg', 'pwa-192x192.png', 'pwa-512x512.png'],
      manifest: {
        name: 'BriefReady — The Evidence Desk',
        short_name: 'BriefReady',
        description:
          'Turn messy client messages into quote-backed briefs, checklists, and clarifying questions offline in your browser.',
        theme_color: '#14534A',
        background_color: '#F6F4EF',
        display: 'standalone',
        start_url: '/',
        icons: [
          {
            src: 'pwa-192x192.png',
            sizes: '192x192',
            type: 'image/png',
            purpose: 'any',
          },
          {
            src: 'pwa-512x512.png',
            sizes: '512x512',
            type: 'image/png',
            purpose: 'any maskable',
          },
          {
            src: 'favicon.svg',
            sizes: 'any',
            type: 'image/svg+xml',
            purpose: 'any',
          },
        ],
      },
      workbox: {
        globPatterns: ['**/*.{js,css,html,svg,png,woff2}'],
        cleanupOutdatedCaches: true,
        skipWaiting: false,
        clientsClaim: false,
        runtimeCaching: [
          {
            urlPattern: ({ request }) => request.mode === 'navigate',
            handler: 'NetworkFirst',
            options: {
              cacheName: 'html-navigation',
              networkTimeoutSeconds: 3,
            },
          },
        ],
      },
    }),
    preloadCriticalFontPlugin(),
    visualizer({
      filename: 'node_modules/.tmp/bundle-stats.json',
      template: 'raw-data',
      gzipSize: true,
    }),
  ],
  test: {
    environment: 'jsdom',
    globals: true,
    testTimeout: 30000,
    maxWorkers: 2,
    setupFiles: ['./src/tests/setup.ts'],
    include: ['src/tests/**/*.test.{ts,tsx}'],
  },
});
