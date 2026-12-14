import tseslint from 'typescript-eslint';
import { typescriptRules } from '@kimba-ai/eslint-config';
export default [
  {
    files: ['src/**/*.{ts,tsx}'],
    languageOptions: {
      parser: tseslint.parser,
      parserOptions: { projectService: true, tsconfigRootDir: import.meta.dirname },
    },
    plugins: { '@typescript-eslint': tseslint.plugin },
    rules: typescriptRules,
  },
];
