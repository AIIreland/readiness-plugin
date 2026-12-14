import { URL } from 'node:url';
import { readFile, mkdir, writeFile } from 'node:fs/promises';
import { resolve, relative, sep } from 'node:path';
import { parseArgs } from 'node:util';
import { z } from 'zod';
const { values } = parseArgs({
  options: {
    package: { type: 'string', default: 'dist/plugin' },
    origin: { type: 'string' },
    network: { type: 'boolean', default: false },
    output: { type: 'string', default: 'dist/submission/preflight.json' },
  },
});
const folder = resolve(values.package);
const manifest = z
  .object({
    name: z.literal('ai-ireland'),
    version: z.string(),
    author: z.object({ name: z.string(), email: z.email().optional() }),
    extensions: z.object({
      'com.openai': z.object({
        interface: z.object({
          displayName: z.string().min(1).max(30),
          shortDescription: z.string().min(1).max(30),
          longDescription: z.string().min(1).max(4000),
          supportURL: z.url(),
          websiteURL: z.url(),
          privacyPolicyURL: z.url(),
          termsOfServiceURL: z.url(),
          logo: z.string(),
          composerIcon: z.string(),
        }),
        review: z.object({
          test_cases: z.object({
            positive: z.array(z.unknown()).length(5),
            negative: z.array(z.unknown()).length(3),
          }),
          demo_recording_url: z.url().optional(),
          commerce: z.literal(false),
        }),
        onboardingSkill: z.string(),
      }),
    }),
  })
  .parse(JSON.parse(await readFile(`${folder}/plugin.json`, 'utf8')));
const serverSchema = z.object({
  type: z.literal('streamable-http'),
  url: z.url(),
  extensions: z.object({
    'com.openai': z.object({
      auth: z.object({
        type: z.literal('mixed'),
        client: z.strictObject({ mode: z.literal('dcr') }),
        registrationUrl: z.url(),
      }),
    }),
  }),
});
const config = z
  .object({ mcpServers: z.object({ 'ai-ireland': serverSchema }) })
  .parse(JSON.parse(await readFile(`${folder}/mcp.json`, 'utf8')));

const extension = manifest.extensions['com.openai'];
const origin = new URL(values.origin ?? config.mcpServers['ai-ireland'].url.replace(/\/mcp$/, ''));
if (
  origin.protocol !== 'https:' ||
  origin.username ||
  origin.password ||
  origin.pathname !== '/' ||
  origin.search ||
  origin.hash
)
  throw new Error('Use a public HTTPS origin without a path, credentials, query or fragment.');
const checks = [];
function check(name, passed, detail) {
  checks.push({ name, passed, detail });
}
check(
  'publisher',
  manifest.author.name !== 'Publisher confirmation required' && manifest.author.email !== undefined,
  'Confirm the legal publisher, monitored email and OpenAI verification separately.',
);
const website =
  origin.origin === 'https://mcp.aiireland.ie' ? 'https://aiireland.ie' : origin.origin;
check(
  'websiteURL',
  extension.interface.websiteURL === website,
  'Use the publisher website for this release.',
);
for (const [name, path] of Object.entries({
  supportURL: '/support',
  privacyPolicyURL: '/privacy',
  termsOfServiceURL: '/terms',
}))
  check(
    name,
    Reflect.get(extension.interface, name) === `${origin.origin}${path}`,
    'Public listing URLs must belong to the chosen release origin.',
  );
check(
  'mcp-url',
  config.mcpServers['ai-ireland'].url === `${origin.origin}/mcp`,
  'A stable production MCP endpoint is required.',
);
check(
  'oauth-registration',
  config.mcpServers['ai-ireland'].extensions['com.openai'].auth.registrationUrl ===
    `${origin.origin}/oauth/register`,
  'Use the release origin’s supported DCR endpoint without packaged client credentials.',
);
for (const path of [
  extension.interface.logo,
  extension.interface.composerIcon,
  extension.onboardingSkill,
]) {
  const file = resolve(folder, path);
  const escaped = relative(folder, file);
  if (escaped.startsWith(`..${sep}`) || escaped === '..' || !path.startsWith('./'))
    throw new Error('Package reference leaves its root.');
  await readFile(file);
  check(`included:${path}`, true, 'Referenced asset is present.');
}
check(
  'review-video',
  extension.review.demo_recording_url !== undefined,
  'A complete reviewer-accessible walkthrough URL is still required. A local/staging demo is not that verification.',
);
check(
  'review-cases',
  true,
  'Five positive and three negative cases included; production and actual-host execution must be recorded separately.',
);
async function get(path) {
  return await globalThis.fetch(`${origin.origin}${path}`, {
    redirect: 'error',
    signal: globalThis.AbortSignal.timeout(15000),
  });
}
async function rpc(method, params) {
  const response = await globalThis.fetch(`${origin.origin}/mcp`, {
    method: 'POST',
    redirect: 'error',
    signal: globalThis.AbortSignal.timeout(20000),
    headers: { 'Content-Type': 'application/json', Accept: 'application/json, text/event-stream' },
    body: JSON.stringify({ jsonrpc: '2.0', id: 1, method, params }),
  });
  if (!response.ok) throw new Error(`MCP HTTP ${response.status}`);
  const body = await response.text();
  const raw = body.startsWith('event:')
    ? body
        .split('\n')
        .find((line) => line.startsWith('data: '))
        ?.slice(6)
    : body;
  return z.object({ result: z.record(z.string(), z.unknown()) }).parse(JSON.parse(raw ?? '{}'))
    .result;
}
if (values.network) {
  try {
    const health = await get('/health');
    check('https-health', health.ok, `HTTP ${health.status}`);
    if (health.ok) {
      for (const path of ['/privacy', '/terms', '/support']) {
        const response = await get(path);
        const body = await response.text();
        check(
          `public:${path}`,
          response.ok &&
            !body.includes('A support contact must be configured before public launch.'),
          `HTTP ${response.status}; publisher/contact and policy content require human review.`,
        );
      }
      const discovery = await get('/.well-known/oauth-authorization-server');
      const oauth = z
        .object({
          issuer: z.string(),
          scopes_supported: z.array(z.string()),
          registration_endpoint: z.url(),
          code_challenge_methods_supported: z.array(z.string()),
        })
        .parse(await discovery.json());
      check(
        'oauth-discovery',
        discovery.ok &&
          oauth.issuer === origin.origin &&
          oauth.registration_endpoint === `${origin.origin}/oauth/register` &&
          oauth.code_challenge_methods_supported.includes('S256') &&
          ['assessments:read', 'assessments:write', 'account:export', 'account:delete'].every(
            (scope) => oauth.scopes_supported.includes(scope),
          ),
        'Discovery and advertised scopes only; real production login is not exercised.',
      );
      const tools = z
        .array(
          z.object({
            name: z.string(),
            _meta: z.object({ ui: z.object({ resourceUri: z.string().optional() }).optional() }),
          }),
        )
        .parse((await rpc('tools/list', {})).tools);
      check(
        'renderer-only-ui',
        tools
          .filter((tool) => tool._meta.ui?.resourceUri !== undefined)
          .every((tool) => tool.name === 'render_assessment') &&
          tools.some((tool) => tool.name === 'render_assessment'),
        'Only the rendering tool may link a UI resource.',
      );
      for (const name of [
        'get_assessment',
        'evaluate_assessment',
        'save_assessment',
        'get_privacy_information',
        'export_guest_assessments',
        'delete_guest_assessments',
        'export_account_data',
        'delete_account',
      ])
        check(
          `tool:${name}`,
          tools.some((tool) => tool.name === name),
          'Descriptor presence only; no mutation or private read was performed.',
        );
      const privacy = z
        .object({
          view: z.object({ screen: z.literal('privacy') }),
          answers: z.array(z.object({ question: z.string(), answer: z.string() })),
        })
        .parse(
          (await rpc('tools/call', { name: 'get_privacy_information', arguments: {} }))
            .structuredContent,
        );
      check(
        'privacy-facts',
        privacy.answers.some((answer) => answer.answer.includes('recovery key')),
        'Public facts include durable guest ownership.',
      );
      const renderer = tools.find((tool) => tool.name === 'render_assessment');
      const resource = z
        .array(z.object({ text: z.string(), mimeType: z.string() }))
        .parse((await rpc('resources/read', { uri: renderer?._meta.ui?.resourceUri })).contents);
      const preview = await get('/preview');
      check(
        'resource-preview-equivalence',
        resource[0]?.text === (await preview.text()) &&
          resource[0]?.mimeType === 'text/html;profile=mcp-app',
        'Successful resource delivery does not prove that a real host mounted it.',
      );
    }
  } catch (error) {
    check(
      'network-check',
      false,
      error instanceof Error ? error.message : 'Read-only network checks did not finish.',
    );
  }
}
const report = {
  checkedAt: new Date().toISOString(),
  origin: origin.origin,
  version: manifest.version,
  networkRequested: values.network,
  checks,
  localPreflightPassed: checks.every((item) => item.passed),
  portalValidation: 'pending',
  productionOAuthAndHostChecks: 'pending',
  destructiveCalls: 0,
  submitted: false,
  published: false,
};
await mkdir(resolve(values.output, '..'), { recursive: true });
await writeFile(values.output, JSON.stringify(report, null, 2));
for (const item of checks)
  console.log(`${item.passed ? 'PASS' : 'PENDING'} ${item.name}: ${item.detail}`);
if (!report.localPreflightPassed) process.exitCode = 1;
