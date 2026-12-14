/** Shared policy; applications retain their stricter product-specific overlays. */
export const baselineRules = {
  '@typescript-eslint/consistent-type-imports': 'error',
  eqeqeq: ['error', 'always'],
};

export const typescriptRules = {
  ...baselineRules,
  '@typescript-eslint/switch-exhaustiveness-check': 'error',
  '@typescript-eslint/no-non-null-assertion': 'error',
  '@typescript-eslint/no-explicit-any': 'error',
  '@typescript-eslint/no-floating-promises': ['error', { ignoreVoid: false }],
};

export const testRules = {
  'no-restricted-syntax': [
    'error',
    { selector: "MemberExpression[property.name='only']", message: 'Run the complete test suite.' },
    { selector: "MemberExpression[property.name='skip']", message: 'Tests must remain active.' },
    {
      selector: "MemberExpression[property.name='todo']",
      message: 'Finish test cases before release.',
    },
  ],
};
