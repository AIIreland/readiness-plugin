import assert from 'node:assert/strict';
import { writeFileSync, rmSync } from 'node:fs';
import { resolve } from 'node:path';
import { spawnSync } from 'node:child_process';
import { ESLint } from 'eslint';
import ts from 'typescript';

const probes = [
  [
    '../../packages/ai-ireland-domain/src/policy.fixture.ts',
    "import type { Principal } from '@ai-ireland/application'; export type Probe = Principal;",
    'domain-is-pure',
  ],
  [
    '../../packages/ai-ireland-contracts/src/policy.fixture.ts',
    "import type { ReactNode } from 'react'; export type Probe = ReactNode;",
    'contracts-dependency-allowlist',
  ],
  [
    '../../packages/ai-ireland-application/src/policy.fixture.ts',
    "import type { App } from '@modelcontextprotocol/ext-apps'; export type Probe = App;",
    'application-dependency-allowlist',
  ],
  [
    'apps/ui/src/policy.fixture.ts',
    "import type { Principal } from '@ai-ireland/application'; export type Probe = Principal;",
    'ui-no-server',
  ],
  [
    '../../packages/ai-ireland-adapters/src/policy.fixture.ts',
    "import type { Env } from '../../../apps/ai-ireland/apps/worker/src/environment'; export type Probe = Env;",
    'adapters-no-apps',
  ],
  [
    'apps/worker/src/policy.fixture.ts',
    "import { dimensionSchema } from '../../../../../packages/ai-ireland-contracts/src/assessment'; export const probe=dimensionSchema;",
    'public-exports-contracts',
  ],
];
const created = [];
try {
  for (const [file, source] of probes) {
    writeFileSync(file, source, { flag: 'wx' });
    created.push(file);
  }
  const run = spawnSync(
    'pnpm',
    [
      'exec',
      'depcruise',
      ...probes.map(([file]) => file),
      '--config',
      '.dependency-cruiser.cjs',
      '--output-type',
      'json',
    ],
    { encoding: 'utf8' },
  );
  if (run.error) throw run.error;
  const report = JSON.parse(run.stdout);
  for (const [file, , rule] of probes)
    assert(
      report.summary.violations.some((v) => v.from === file && v.rule.name === rule),
      `${rule} failed to reject ${file}`,
    );
} finally {
  for (const file of created) rmSync(file, { force: true });
}

const eslint = new ESLint({
  cwd: resolve('../..'),
  overrideConfigFile: resolve('eslint.config.mjs'),
});
const lintCases = [
  [
    'tests/unit/domain.test.ts',
    "import {it} from 'vitest'; it.only.each([1])('probe',()=>{});",
    'no-restricted-syntax',
  ],
  [
    'tests/unit/domain.test.ts',
    "import {it} from 'vitest'; it.skipIf(true)('probe',()=>{});",
    'no-restricted-syntax',
  ],
  [
    'tests/unit/domain.test.ts',
    "import {test} from 'vitest'; test.only('probe',()=>{});",
    'vitest/no-focused-tests',
  ],

  [
    'apps/ui/src/assessment.tsx',
    'export const probe = (value: unknown): string => value as string;',
    '@typescript-eslint/consistent-type-assertions',
  ],
  [
    'apps/ui/src/assessment.tsx',
    'export function probe(value: string): boolean { return value ? true : false; }',
    '@typescript-eslint/strict-boolean-expressions',
  ],
  [
    'apps/ui/src/assessment.tsx',
    'export function probe(): void { void Promise.resolve(); }',
    '@typescript-eslint/no-floating-promises',
  ],
  [
    'apps/ui/src/assessment.tsx',
    "import type { Principal } from '@ai-ireland/application'; export type Probe = Principal;",
    'no-restricted-imports',
  ],
  [
    '../../packages/ai-ireland-domain/src/index.ts',
    'export function probe(): number { return Math.random(); }',
    'no-restricted-properties',
  ],
  [
    '../../packages/ai-ireland-domain/src/index.ts',
    'export function probe(): number { return globalThis.Date.now(); }',
    'no-restricted-globals',
  ],
  [
    'tests/unit/domain.test.ts',
    "import {it} from 'vitest'; it.only('probe',()=>{});",
    'no-restricted-syntax',
  ],
  [
    'tests/unit/domain.test.ts',
    "import {it} from 'vitest'; it.skip('probe',()=>{});",
    'no-restricted-syntax',
  ],
  [
    'tests/unit/domain.test.ts',
    "import {it} from 'vitest'; it.todo('probe');",
    'no-restricted-syntax',
  ],
];
for (const [filePath, source, rule] of lintCases) {
  const [result] = await eslint.lintText(source, { filePath: resolve(filePath) });
  assert(
    result.messages.some((message) => message.ruleId === rule),
    `${rule} did not reject its fixture: ${JSON.stringify(result.messages)}`,
  );
}

function diagnostics(configPath, source) {
  const config = ts.readConfigFile(configPath, ts.sys.readFile);
  const parsed = ts.parseJsonConfigFileContent(config.config, ts.sys, resolve(configPath, '..'));
  const file = resolve(configPath, '../src/policy.fixture.ts');
  const host = ts.createCompilerHost(parsed.options);
  const get = host.getSourceFile.bind(host);
  host.getSourceFile = (name, language, ...rest) =>
    name === file
      ? ts.createSourceFile(name, source, language, true)
      : get(name, language, ...rest);
  const program = ts.createProgram([file], parsed.options, host);
  return ts.getPreEmitDiagnostics(program).filter((d) => d.file?.fileName === file);
}
for (const config of [
  '../../packages/ai-ireland-contracts/tsconfig.json',
  '../../packages/ai-ireland-domain/tsconfig.json',
  '../../packages/ai-ireland-application/tsconfig.json',
]) {
  assert(
    diagnostics(config, 'export const probe = window.document;').length > 0,
    `${config} leaked DOM globals`,
  );
  assert(
    diagnostics(config, 'export const probe = process.env;').length > 0,
    `${config} leaked Node globals`,
  );
  assert.equal(diagnostics(config, 'export const probe: string = "pure";').length, 0);
}
assert(
  diagnostics('apps/ui/tsconfig.json', 'export const probe = process.env;').length > 0,
  'UI leaked Node globals',
);
assert(
  diagnostics('apps/worker/tsconfig.json', 'export const probe = document.body;').length > 0,
  'Worker leaked DOM globals',
);
for (const source of [
  "import type {ToolCaller} from '@ai-ireland/contracts'; declare const call:ToolCaller; export const probe=call('unknown_tool',{});",
  "import type {ToolCaller} from '@ai-ireland/contracts'; declare const call:ToolCaller; export const probe=call('get_assessment',{track:'invalid'});",
  "import type {ToolCaller} from '@ai-ireland/contracts'; declare const call:ToolCaller; export const probe: Promise<string>=call('get_assessment',{track:'personal'});",
])
  assert(
    diagnostics('apps/ui/tsconfig.json', source).length > 0,
    'Invalid tool call passed type checking',
  );
assert.equal(
  diagnostics(
    'apps/ui/tsconfig.json',
    "import type {ToolCaller,Questionnaire} from '@ai-ireland/contracts'; declare const call:ToolCaller; export const probe: Promise<Questionnaire>=call('get_assessment',{track:'personal'});",
  ).length,
  0,
);
console.log('Architecture, lint, environment and typed tool negative fixtures passed.');
