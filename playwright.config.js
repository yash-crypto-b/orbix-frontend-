import { defineConfig } from '@playwright/test';
export default defineConfig({
  testDir: './tests/ui',
  fullyParallel: false,
  workers: 1,
  timeout: 30000,
  reporter: [['list'], ['html', { open: 'never' }], ['json', { outputFile: 'test-results/results.json' }]],
  use: { channel: process.env.PLAYWRIGHT_CHANNEL || 'chrome', viewport: { width: 1440, height: 1000 }, screenshot: 'only-on-failure', trace: 'retain-on-failure' },
  projects: [
    { name: 'isolated', testIgnore: /live.spec.js/, use: { baseURL: 'http://127.0.0.1:4174' } },
    { name: 'live', testMatch: /live.spec.js/, use: { baseURL: process.env.LOGIN_URL || 'http://127.0.0.1:5173', trace: 'off', screenshot: 'off' } },
  ],
  webServer: { command: 'npm run dev -- --host 127.0.0.1 --port 4174 --strictPort', url: 'http://127.0.0.1:4174', reuseExistingServer: !process.env.CI },
});
