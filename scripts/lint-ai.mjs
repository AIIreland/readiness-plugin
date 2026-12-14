import { execFileSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';

const root = fileURLToPath(new URL('../', import.meta.url));
execFileSync(
  process.execPath,
  [
    'apps/ai-ireland/node_modules/eslint/bin/eslint.js',
    '--config',
    'apps/ai-ireland/eslint.config.mjs',
    'apps/ai-ireland',
    'packages/ai-ireland-contracts',
    'packages/ai-ireland-domain',
    'packages/ai-ireland-application',
    'packages/ai-ireland-adapters',
    '--max-warnings',
    '0',
  ],
  { cwd: root, stdio: 'inherit' },
);
