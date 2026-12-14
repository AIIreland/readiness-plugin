import { typescriptRules } from '@kimba-ai/eslint-config';
import eslint from '@eslint/js';
import { fileURLToPath, URL } from 'node:url';
import tseslint from 'typescript-eslint';
import hooks from 'eslint-plugin-react-hooks';
import a11y from 'eslint-plugin-jsx-a11y';
import vitest from '@vitest/eslint-plugin';
const configurations = tseslint.config(
  {
    ignores: [
      'dist/**',
      'coverage/**',
      'node_modules/**',
      '.wrangler/**',
      'test-results/**',
      'playwright-report/**',
      '**/*.generated.*',
    ],
  },
  eslint.configs.recommended,
  ...tseslint.configs.strictTypeChecked,
  ...tseslint.configs.stylisticTypeChecked,
  {
    files: ['**/*.ts', '**/*.tsx'],
    languageOptions: {
      parserOptions: { projectService: true, tsconfigRootDir: import.meta.dirname },
    },
    linterOptions: { noInlineConfig: true, reportUnusedDisableDirectives: 'error' },
    plugins: { 'react-hooks': hooks, 'jsx-a11y': a11y },
    rules: {
      ...typescriptRules,
      ...hooks.configs.recommended.rules,
      ...a11y.configs.recommended.rules,
      '@typescript-eslint/consistent-type-imports': 'error',
      '@typescript-eslint/switch-exhaustiveness-check': 'error',
      '@typescript-eslint/no-non-null-assertion': 'error',
      '@typescript-eslint/no-unsafe-type-assertion': 'error',
      '@typescript-eslint/no-restricted-types': [
        'error',
        { types: { Function: 'Use an explicit signature.' } },
      ],
      'no-console': 'error',
      eqeqeq: 'error',
    },
  },
  {
    files: ['apps/**/*.{ts,tsx}', 'packages/**/*.{ts,tsx}'],
    rules: {
      '@typescript-eslint/consistent-type-assertions': ['error', { assertionStyle: 'never' }],
      '@typescript-eslint/explicit-module-boundary-types': 'error',
      '@typescript-eslint/strict-boolean-expressions': [
        'error',
        { allowString: false, allowNumber: false, allowNullableObject: true },
      ],
      '@typescript-eslint/no-floating-promises': ['error', { ignoreVoid: false }],
      '@typescript-eslint/return-await': ['error', 'always'],
      '@typescript-eslint/no-import-type-side-effects': 'error',
      'no-nested-ternary': 'error',
      complexity: ['error', 15],
      'max-depth': ['error', 4],
    },
  },
  ...[
    [
      'packages/contracts/**/*.ts',
      [
        '@ai-ireland/domain',
        '@ai-ireland/application',
        '@ai-ireland/adapters',
        'react',
        'react-dom',
        'node:*',
      ],
    ],
    [
      'packages/domain/**/*.ts',
      ['@ai-ireland/application', '@ai-ireland/adapters', 'react', 'react-dom', 'node:*'],
    ],
    ['packages/application/**/*.ts', ['@ai-ireland/adapters', 'react', 'react-dom', 'node:*']],
    [
      'apps/ui/**/*.{ts,tsx}',
      ['@ai-ireland/domain', '@ai-ireland/application', '@ai-ireland/adapters', 'node:*'],
    ],
  ].map(([files, group]) => ({
    files: [files],
    rules: {
      'no-restricted-imports': [
        'error',
        {
          patterns: [
            { group, message: 'Import only permitted layers through their public exports.' },
            { group: ['@ai-ireland/*/*'], message: 'Use the public package entrypoint.' },
          ],
        },
      ],
    },
  })),
  {
    files: ['tests/**/*.{ts,tsx}'],
    rules: {
      'no-restricted-syntax': [
        'error',
        {
          selector: "MemberExpression[property.name='only']",
          message: 'Focused tests must not be committed.',
        },
        {
          selector: 'MemberExpression[property.name=/^(skip|skipIf|runIf)$/]',
          message: 'Skipped tests must not be committed.',
        },
        {
          selector: "MemberExpression[property.name='todo']",
          message: 'Pending tests must not be committed.',
        },
      ],
    },
  },
  {
    files: ['tests/**/*.test.ts', 'tests/**/*.test.tsx'],
    plugins: { vitest },
    rules: {
      '@typescript-eslint/unbound-method': 'off',
      'vitest/unbound-method': 'error',
      'vitest/no-focused-tests': 'error',
      'vitest/no-disabled-tests': 'error',
      'vitest/warn-todo': 'error',
    },
  },
  {
    files: ['packages/domain/**/*.ts'],
    rules: {
      'no-restricted-properties': [
        'error',
        {
          object: 'Math',
          property: 'random',
          message: 'Inject randomness outside the deterministic domain.',
        },
      ],
      'no-restricted-globals': [
        'error',
        'fetch',
        'process',
        'window',
        'document',
        'Date',
        'crypto',
        'globalThis',
        'performance',
        'setTimeout',
        'setInterval',
      ],
    },
  },
  {
    files: ['**/*.mjs', '**/*.cjs'],
    extends: [tseslint.configs.disableTypeChecked],
    languageOptions: { globals: { process: 'readonly', console: 'readonly', module: 'readonly' } },
  },
);

const workspaceRoot = fileURLToPath(new URL('../../', import.meta.url));
function workspacePattern(pattern) {
  if (pattern.startsWith('packages/**/'))
    return pattern.replace('packages/**/', 'packages/ai-ireland-*/**/');
  if (pattern.startsWith('packages/')) return pattern.replace('packages/', 'packages/ai-ireland-');
  if (pattern.startsWith('apps/') || pattern.startsWith('tests/'))
    return `apps/ai-ireland/${pattern}`;
  return pattern;
}
export default configurations.map((configuration) => {
  if (Object.keys(configuration).length === 1 && configuration.ignores)
    return {
      ignores: configuration.ignores.map((pattern) =>
        pattern.startsWith('**/') ? pattern : `**/${pattern}`,
      ),
    };
  return {
    ...configuration,
    basePath: workspaceRoot,
    ...(configuration.files ? { files: configuration.files.map(workspacePattern) } : {}),
  };
});
