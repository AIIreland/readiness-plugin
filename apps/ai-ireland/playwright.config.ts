import { defineConfig, devices } from '@playwright/test';
const testOrigin = 'http://127.0.0.1:18787';
export default defineConfig({
  testDir: 'tests/e2e',
  outputDir: process.env.AI_IRELAND_TEST_OUTPUT_DIR ?? 'test-results',
  fullyParallel: true,
  workers: 2,
  retries: process.env.CI ? 2 : 0,
  use: { baseURL: testOrigin, trace: 'retain-on-failure' },
  projects: [
    { name: 'desktop', use: { ...devices['Desktop Chrome'] } },
    { name: 'mobile', use: { ...devices['iPhone 13'], defaultBrowserType: 'chromium' } },
  ],
  webServer: {
    command: `pnpm build:ui && pnpm exec wrangler dev --port 18787 --var PUBLIC_ORIGIN:${testOrigin}`,
    url: `${testOrigin}/health`,
    reuseExistingServer: false,
    timeout: 120000,
  },
});
