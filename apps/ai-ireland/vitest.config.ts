import { defineConfig } from 'vitest/config';
import { fileURLToPath } from 'node:url';
const aliases = Object.fromEntries(
  ['contracts', 'domain', 'application', 'adapters'].map((name) => [
    `@ai-ireland/${name}`,
    fileURLToPath(new URL(`../../packages/ai-ireland-${name}/src/index.ts`, import.meta.url)),
  ]),
);
export default defineConfig({
  resolve: {
    alias: {
      ...aliases,
      'cloudflare:workers': fileURLToPath(
        new URL('./tests/cloudflare-runtime.ts', import.meta.url),
      ),
    },
  },
  test: {
    include: ['tests/unit/**/*.test.{ts,tsx}', 'tests/integration/**/*.test.ts'],
    environment: 'node',
    server: { deps: { inline: ['@cloudflare/workers-oauth-provider'] } },
    setupFiles: ['tests/setup.ts'],
    coverage: {
      provider: 'v8',
      allowExternal: true,
      include: ['../../packages/ai-ireland-*/src/**/*.{ts,tsx}', 'apps/*/src/**/*.{ts,tsx}'],
      exclude: ['**/*.d.ts', '**/*.generated.*'],
      reporter: ['text', 'html', 'json-summary'],
      thresholds: {
        perFile: true,
        lines: 80,
        statements: 80,
        functions: 80,
        branches: 80,
        '../../packages/ai-ireland-contracts/src/**': { lines: 95, branches: 95 },
        '../../packages/ai-ireland-domain/src/**': { lines: 95, branches: 95 },
        '../../packages/ai-ireland-application/src/**': { lines: 95, branches: 95 },
        'apps/ui/src/guest-data.tsx': { lines: 95, branches: 95 },
        'apps/ui/src/guest-session.ts': { lines: 95, branches: 95 },
        'apps/worker/src/guest-routes.ts': { lines: 95, branches: 95 },
        'apps/worker/src/rate-limits.ts': { lines: 95, branches: 95 },
        '../../packages/ai-ireland-adapters/src/guest-store.ts': { lines: 95, branches: 95 },
        '../../packages/ai-ireland-adapters/src/store.ts': { lines: 95, branches: 95 },
        '../../packages/ai-ireland-adapters/src/mcp-guests.ts': { lines: 95, branches: 95 },
        'apps/ui/src/privacy.tsx': { lines: 95, branches: 95 },
        'apps/worker/src/website.ts': { lines: 95, branches: 95 },
        '../../packages/ai-ireland-adapters/src/mcp-account.ts': { lines: 95, branches: 95 },
        '../../packages/ai-ireland-adapters/src/mcp-preferences.ts': { lines: 95, branches: 95 },
        '../../packages/ai-ireland-adapters/src/mcp-common.ts': { lines: 95, branches: 95 },
        'apps/worker/src/oauth-provider.ts': { lines: 95, branches: 95 },
        'apps/worker/src/index.ts': { lines: 95, branches: 95 },
        'apps/worker/src/account-routes.ts': { lines: 95, branches: 95 },
        'apps/worker/src/cleanup.ts': { lines: 95, branches: 95 },
        '../../packages/ai-ireland-adapters/src/auth.ts': { lines: 95, branches: 95 },
        '../../packages/ai-ireland-adapters/src/identity.ts': { lines: 95, branches: 95 },
      },
    },
  },
});
