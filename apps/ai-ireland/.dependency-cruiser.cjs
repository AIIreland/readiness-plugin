const layers = (...names) => `^\\.\\./\\.\\./packages/ai-ireland-(?:${names.join('|')})/`;
const allLayers = '^\\.\\./\\.\\./packages/ai-ireland-';
const vendor = (names) => `(?:^|/)node_modules/(?:${names})/`;
module.exports = {
  forbidden: [
    { name: 'no-cycles', severity: 'error', from: {}, to: { circular: true } },
    { name: 'no-unresolved', severity: 'error', from: {}, to: { couldNotResolve: true } },
    {
      name: 'no-production-to-tests',
      severity: 'error',
      from: { path: `^apps/|${allLayers}` },
      to: { path: '^tests/' },
    },
    {
      name: 'domain-is-pure',
      severity: 'error',
      from: { path: layers('domain') },
      to: { pathNot: layers('domain', 'contracts') },
    },
    {
      name: 'contracts-independent',
      severity: 'error',
      from: { path: layers('contracts') },
      to: { path: '^apps/|^\\.\\./\\.\\./packages/ai-ireland-(?!contracts/)' },
    },
    {
      name: 'application-no-adapters',
      severity: 'error',
      from: { path: layers('application') },
      to: { path: `^apps/|${layers('adapters')}` },
    },
    {
      name: 'ui-no-server',
      severity: 'error',
      from: { path: '^apps/ui/' },
      to: { path: `^apps/worker/|${layers('application', 'adapters', 'domain')}` },
    },
    {
      name: 'adapters-no-apps',
      severity: 'error',
      from: { path: layers('adapters') },
      to: { path: '^apps/' },
    },
    ...[
      ['contracts', `${layers('contracts')}|${vendor('zod')}`],
      ['application', layers('application', 'contracts', 'domain')],
      [
        'adapters',
        `${layers('adapters', 'application', 'contracts', 'domain')}|${vendor('zod|jose|@cloudflare/workers-oauth-provider|@cloudflare/workers-types|@modelcontextprotocol/(?:server|core|ext-apps)|@openai/mcp-extensions')}|^(node:)?crypto$`,
      ],
    ].map(([layer, allowed]) => ({
      name: `${layer}-dependency-allowlist`,
      severity: 'error',
      from: { path: layers(layer) },
      to: { pathNot: allowed },
    })),
    {
      name: 'ui-dependency-allowlist',
      severity: 'error',
      from: { path: '^apps/ui/' },
      to: {
        pathNot: `^apps/(ui|shared)/|^\\.\\./\\.\\./packages/(?:ui|design-tokens|brand-assets|mcp-app-connection)/|${layers('contracts')}|${vendor('react|react-dom|zod|@modelcontextprotocol/ext-apps')}`,
      },
    },
    {
      name: 'worker-dependency-allowlist',
      severity: 'error',
      from: { path: '^apps/worker/' },
      to: {
        pathNot: `^apps/(worker|shared)/|${layers('contracts', 'domain', 'application', 'adapters')}|${vendor('zod|jose|@cloudflare/workers-types|@cloudflare/workers-oauth-provider|@modelcontextprotocol/server')}|^cloudflare:workers$`,
      },
    },
    ...['contracts', 'domain', 'application', 'adapters'].map((name) => ({
      name: `public-exports-${name}`,
      severity: 'error',
      from: { pathNot: layers(name) },
      to: { path: `${layers(name)}src/(?!index\\.ts)` },
    })),
  ],
  options: {
    tsPreCompilationDeps: true,
    tsConfig: { fileName: 'tsconfig.json' },
    doNotFollow: { path: 'node_modules' },
    enhancedResolveOptions: { exportsFields: ['exports'], conditionNames: ['import', 'default'] },
  },
};
