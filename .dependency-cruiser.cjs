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
      to: { pathNot: '^packages/(domain|contracts)/' },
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
    {
      name: 'adapters-no-apps',
      severity: 'error',
      from: { path: '^packages/adapters/' },
      to: { path: '^apps/' },
    },
    ...[
      ['contracts', '^packages/contracts/|node_modules/zod/'],
      ['application', '^packages/(application|contracts|domain)/'],
      [
        'adapters',
        '^packages/(adapters|application|contracts|domain)/|node_modules/(zod|jose|@cloudflare/workers-oauth-provider|@cloudflare/workers-types|@modelcontextprotocol/(server|core|ext-apps)|@openai/mcp-extensions)/|^(node:)?crypto$',
      ],
    ].map(([layer, allowed]) => ({
      name: `${layer}-dependency-allowlist`,
      severity: 'error',
      from: { path: `^packages/${layer}/` },
      to: { pathNot: allowed },
    })),
    {
      name: 'ui-dependency-allowlist',
      severity: 'error',
      from: { path: '^apps/ui/' },
      to: {
        pathNot:
          '^apps/(ui|shared)/|^packages/contracts/|node_modules/(react|react-dom|zod|@modelcontextprotocol/ext-apps)/',
      },
    },
    {
      name: 'worker-dependency-allowlist',
      severity: 'error',
      from: { path: '^apps/worker/' },
      to: {
        pathNot:
          '^apps/(worker|shared)/|^packages/(contracts|domain|application|adapters)/|node_modules/(zod|jose|@cloudflare/workers-types|@cloudflare/workers-oauth-provider|@modelcontextprotocol/server)/|^cloudflare:workers$',
      },
    },
    ...['contracts', 'domain', 'application', 'adapters'].map((name) => ({
      name: `public-exports-${name}`,
      severity: 'error',
      from: { pathNot: `^packages/${name}/` },
      to: { path: `^packages/${name}/src/(?!index\\.ts)` },
    })),
  ],
  options: {
    tsPreCompilationDeps: true,
    tsConfig: { fileName: 'tsconfig.json' },
    doNotFollow: { path: 'node_modules' },
    enhancedResolveOptions: { exportsFields: ['exports'], conditionNames: ['import', 'default'] },
  },
};
