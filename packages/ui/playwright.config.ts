import { defineConfig } from '@playwright/test';

export default defineConfig({
  testDir: 'tests/browser',
  forbidOnly: true,
  retries: 0,
  workers: 1,
  use: { baseURL: 'http://127.0.0.1:4328', trace: 'retain-on-failure' },
  webServer: {
    command: 'pnpm dev:gallery',
    url: 'http://127.0.0.1:4328',
    reuseExistingServer: false,
  },
});
