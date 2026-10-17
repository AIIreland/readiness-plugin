import { spawnSync } from 'node:child_process';
const projects = [
  'tsconfig.json',
  'tsconfig.content.json',
  ...[
    'apps/ui',
    'apps/worker',
    'packages/contracts',
    'packages/domain',
    'packages/application',
    'packages/adapters',
  ].map((path) => `${path}/tsconfig.json`),
];
for (const project of projects) {
  const result = spawnSync('pnpm', ['exec', 'tsc', '--noEmit', '--project', project], {
    stdio: 'inherit',
  });
  if (result.error) throw result.error;
  if (result.status !== 0) process.exit(result.status ?? 1);
}
