import { defineConfig, devices } from '@playwright/test';
import config from './playwright.config';

export default defineConfig({
  ...config,
  projects: [{ name: 'webkit', testMatch: 'embedded.spec.ts', use: { ...devices['iPhone 13'] } }],
});
