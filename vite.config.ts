/// <reference types="vitest/config" />
import { execFileSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import react from '@vitejs/plugin-react';
import { defineConfig } from 'vite';
import { VitePWA } from 'vite-plugin-pwa';
import { theme } from './kit/theme.ts';

// The deploy workflow sets BASE_PATH to /<repository name>/ for GitHub Pages.
const base = process.env.BASE_PATH ?? '/';

/** Short commit hash shown in the parent area's About page. */
function appVersion(): string {
  const sha = process.env.GITHUB_SHA;
  if (sha) return sha.slice(0, 7);
  try {
    return execFileSync('git', ['rev-parse', '--short', 'HEAD'], {
      stdio: ['ignore', 'pipe', 'ignore'],
    })
      .toString()
      .trim();
  } catch {
    return 'dev';
  }
}

const fromRoot = (path: string) => fileURLToPath(new URL(path, import.meta.url));

export default defineConfig({
  base,
  define: {
    __APP_VERSION__: JSON.stringify(appVersion()),
    __BUILD_DATE__: JSON.stringify(new Date().toISOString().slice(0, 10)),
  },
  resolve: {
    alias: [
      { find: /^@kit$/, replacement: fromRoot('./kit/index.ts') },
      { find: /^@kit\//, replacement: fromRoot('./kit/') },
      { find: /^@app\//, replacement: fromRoot('./app/') },
    ],
  },
  plugins: [
    react(),
    VitePWA({
      // Updates wait for the home screen (app/pwa.ts); nothing is injected into index.html.
      registerType: 'prompt',
      injectRegister: false,
      // The glob below already precaches every icon.
      includeManifestIcons: false,
      manifest: {
        id: base,
        name: 'Little Heroes',
        short_name: 'Heroes',
        description: 'Wordless games for little heroes.',
        lang: 'en',
        display: 'standalone',
        orientation: 'landscape',
        start_url: base,
        scope: base,
        theme_color: theme.app.themeColor,
        background_color: theme.app.backgroundColor,
        categories: ['education', 'games', 'kids'],
        icons: [
          { src: 'pwa-192x192.png', sizes: '192x192', type: 'image/png' },
          { src: 'pwa-512x512.png', sizes: '512x512', type: 'image/png' },
          {
            src: 'maskable-icon-512x512.png',
            sizes: '512x512',
            type: 'image/png',
            purpose: 'maskable',
          },
        ],
      },
      workbox: {
        // Precache the whole app, every game included, so it all works offline.
        // (The plugin adds the manifest itself.)
        globPatterns: ['**/*.{js,css,html,svg,png,ico,woff2,mp3}'],
        // The first install takes control at once, so lazy game chunks load from the cache
        // even before the first reload. Later versions still wait for the home screen.
        clientsClaim: true,
        cleanupOutdatedCaches: true,
      },
    }),
  ],
  test: {
    include: ['**/*.test.ts'],
    exclude: ['**/node_modules/**', 'dist/**', 'dist-e2e/**', 'dist-e2e-update/**'],
    environment: 'node',
  },
});
