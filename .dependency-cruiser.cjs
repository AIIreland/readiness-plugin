module.exports = {
  forbidden: [
    { name: 'no-cycles', severity: 'error', from: {}, to: { circular: true } },
    { name: 'no-unresolved', severity: 'error', from: {}, to: { couldNotResolve: true } },
    {
      name: 'no-production-to-tests',
      severity: 'error',
      from: { path: '^(apps|packages)/' },
      to: { path: '^tests/' },
    },
    {
      name: 'domain-is-pure',
      severity: 'error',
      from: { path: '^packages/domain/' },
      to: { pathNot: '^packages/(domain|contracts)/', dependencyTypesNot: ['type-only'] },
    },
    {
      name: 'contracts-independent',
      severity: 'error',
      from: { path: '^packages/contracts/' },
      to: { path: '^(apps|packages/(?!contracts))' },
    },
    {
      name: 'application-no-adapters',
      severity: 'error',
      from: { path: '^packages/application/' },
      to: { path: '^(apps|packages/adapters)/' },
    },
    {
      name: 'ui-no-server',
      severity: 'error',
      from: { path: '^apps/ui/' },
      to: { path: '^(apps/worker|packages/(application|adapters|domain))/' },
    },
    ...['contracts', 'domain', 'application', 'adapters'].map((name) => ({
      name: `public-exports-${name}`,
      severity: 'error',
      from: { pathNot: `^packages/${name}/` },
      to: { path: `^packages/${name}/src/(?!index\\.ts)` },
    })),
  ],
  options: {
    tsConfig: { fileName: 'tsconfig.json' },
    doNotFollow: { path: 'node_modules' },
    enhancedResolveOptions: { exportsFields: ['exports'], conditionNames: ['import', 'default'] },
  },
};
