import { defineConfig, devices } from '@playwright/test';

// Tests run against a production build served by `vite preview` under the same kind of
// sub-path as GitHub Pages, so base-path mistakes show up here first.
// Every run builds and serves its own copy: it never reuses a server that's already up, which
// could be another worktree's build. To run two worktrees' suites at once, give one of them
// another E2E_PORT (the update test uses the port after it).
const port = Number(process.env.E2E_PORT ?? 4173);
const base = '/little-heroes/';
const ipadLandscape = { width: 1180, height: 820 };

export default defineConfig({
  testMatch: '**/*.e2e.ts',
  testIgnore: ['**/node_modules/**'],
  fullyParallel: true,
  forbidOnly: !!process.env.CI,
  retries: process.env.CI ? 1 : 0,
  reporter: process.env.CI ? [['github'], ['html', { open: 'never' }]] : 'list',
  use: {
    baseURL: `http://localhost:${port}${base}`,
    trace: 'on-first-retry',
  },
  projects: [
    {
      name: 'chromium',
      use: { ...devices['Desktop Chrome'], viewport: ipadLandscape, hasTouch: true },
    },
    {
      name: 'webkit',
      use: { ...devices['Desktop Safari'], viewport: ipadLandscape, hasTouch: true },
    },
  ],
  webServer: [
    {
      command: `npm run build -- --outDir dist-e2e && npm run preview -- --outDir dist-e2e --port ${port} --strictPort`,
      env: { BASE_PATH: base },
      url: `http://localhost:${port}${base}`,
      reuseExistingServer: false,
      timeout: 180_000,
    },
    {
      // A second copy of the app for app/update.e2e.ts, which deploys a "new version" to it.
      command: `npm run build -- --outDir dist-e2e-update && npm run preview -- --outDir dist-e2e-update --port ${port + 1} --strictPort --bypass-lock`,
      env: { BASE_PATH: base },
      url: `http://localhost:${port + 1}${base}`,
      reuseExistingServer: false,
      timeout: 180_000,
    },
  ],
});
