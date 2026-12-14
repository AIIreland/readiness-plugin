import { Buffer } from 'node:buffer';
import { URL } from 'node:url';
import { cp, mkdir, readFile, rm, stat, writeFile } from 'node:fs/promises';
import { resolve } from 'node:path';
import { execFileSync } from 'node:child_process';
import { z } from 'zod';
const { values } = await import('node:util').then(({ parseArgs }) =>
  parseArgs({
    options: {
      origin: { type: 'string' },
      publisher: { type: 'string' },
      email: { type: 'string' },
      'demo-url': { type: 'string' },
      draft: { type: 'boolean', default: false },
    },
  }),
);
function publicHttps(value) {
  const url = new URL(value);
  if (url.protocol !== 'https:' || url.username || url.password || url.hash)
    throw new Error('Use an absolute HTTPS URL without credentials or a fragment.');
  return url;
}
const origin = publicHttps(values.origin ?? 'https://invalid.example');
if (origin.hostname.endsWith('.example') || origin.pathname !== '/' || origin.search)
  throw new Error('Provide --origin https://your-real-domain.');
if (!values.draft && (!values.publisher || !values.email))
  throw new Error(
    'Provide --publisher "Legal publisher name" and --email support@your-real-domain, or use --draft.',
  );
const website =
  origin.origin === 'https://mcp.aiireland.ie' ? 'https://aiireland.ie' : origin.origin;
const publisher =
  values.publisher === undefined
    ? 'Publisher confirmation required'
    : z.string().trim().min(1).max(80).parse(values.publisher);
const email = values.email === undefined ? undefined : z.email().max(320).parse(values.email);
const demoUrl = values['demo-url'] === undefined ? undefined : publicHttps(values['demo-url']).href;
const caseSchema = z.strictObject({
  description: z.string().min(1).max(4000),
  prompt: z.string().min(1),
  tools_triggered: z.string().min(1).optional(),
  expected_behavior: z.string().min(1),
});
const sourceSchema = z.strictObject({
  displayName: z.string().min(1).max(30),
  shortDescription: z.string().min(1).max(30),
  longDescription: z.string().min(1).max(4000),
  category: z.string().min(1),
  defaultPrompt: z
    .array(
      z
        .string()
        .min(1)
        .max(128)
        .refine((value) => !value.includes('@')),
    )
    .min(1)
    .max(3),
  brandColor: z.string().regex(/^#[\da-f]{6}$/i),
  brandColorDark: z.string().regex(/^#[\da-f]{6}$/i),
  review: z.strictObject({
    test_cases: z.strictObject({
      positive: z.array(caseSchema.extend({ tools_triggered: z.string().min(1) })).length(5),
      negative: z.array(caseSchema).length(3),
    }),
    commerce: z.literal(false),
    commerce_description: z.string().min(1),
  }),
  releaseNotes: z.string().min(1),
});
const source = sourceSchema.parse(JSON.parse(await readFile('plugin/submission.json', 'utf8')));
const { version } = z
  .object({ version: z.string().regex(/^\d+\.\d+\.\d+(?:-[a-z\d.-]+)?$/i) })
  .parse(JSON.parse(await readFile('package.json', 'utf8')));
const folder = resolve('dist/plugin');
await rm(folder, { recursive: true, force: true });
await mkdir(folder, { recursive: true });
for (const path of ['skills', 'assets'])
  await cp(`plugin/${path}`, `${folder}/${path}`, { recursive: true });
const icon = await readFile(`${folder}/assets/icon.svg`, 'utf8');
if (
  !(await stat(`${folder}/assets/icon.svg`)).isFile() ||
  Buffer.byteLength(icon) > 5 * 1024 * 1024 ||
  !icon.includes('viewBox="0 0 512 512"') ||
  /<script|https?:\/\/(?!www.w3.org\/2000\/svg)/i.test(icon)
)
  throw new Error(
    'The listing icon must be a self-contained square SVG, without scripts or remote assets.',
  );
const manifest = {
  $schema: 'https://agent-plugins.org/schemas/1.0.0/plugin.schema.json',
  name: 'ai-ireland',
  version,
  description:
    'Understand your generative AI readiness and build confidence with a practical 30-day action plan.',
  author: { name: publisher, ...(email === undefined ? {} : { email }), url: website },
  homepage: website,
  keywords: ['ai-readiness', 'learning', 'productivity'],
  extensions: {
    'com.openai': {
      onboardingSkill: './skills/setup/SKILL.md',
      interface: {
        displayName: source.displayName,
        shortDescription: source.shortDescription,
        longDescription: source.longDescription,
        developerName: publisher,
        category: source.category,
        capabilities: ['Read assessments', 'Save and delete owned assessments'],
        websiteURL: website,
        supportURL: `${origin.origin}/support`,
        privacyPolicyURL: `${origin.origin}/privacy`,
        termsOfServiceURL: `${origin.origin}/terms`,
        defaultPrompt: source.defaultPrompt,
        brandColor: source.brandColor,
        brandColorDark: source.brandColorDark,
        logo: './assets/icon.svg',
        composerIcon: './assets/icon.svg',
      },
      review: {
        ...source.review,
        ...(demoUrl === undefined ? {} : { demo_recording_url: demoUrl }),
      },
      publication: { release_notes: source.releaseNotes },
    },
  },
};
const mcp = {
  $schema: 'https://agent-plugins.org/schemas/1.0.0/mcp.schema.json',
  mcpServers: {
    'ai-ireland': {
      type: 'streamable-http',
      url: `${origin.origin}/mcp`,
      extensions: {
        'com.openai': {
          auth: {
            type: 'mixed',
            client: { mode: 'dcr' },
            registrationUrl: `${origin.origin}/oauth/register`,
          },
        },
      },
    },
  },
};
await writeFile(`${folder}/plugin.json`, JSON.stringify(manifest, null, 2));
await writeFile(`${folder}/mcp.json`, JSON.stringify(mcp, null, 2));
const archive = resolve(`dist/ai-ireland-plugin${values.draft ? '-draft' : ''}.zip`);
await rm(archive, { force: true });
execFileSync('zip', ['-r', archive, 'plugin.json', 'mcp.json', 'skills', 'assets'], {
  cwd: folder,
  stdio: 'inherit',
});
await writeFile(
  'dist/submission-readiness.json',
  JSON.stringify(
    {
      artifact: archive,
      draft: values.draft,
      version,
      origin: origin.origin,
      localMetadataValidated: true,
      positiveCases: 5,
      negativeCases: 3,
      missingInputs: [
        ...(values.publisher === undefined ? ['confirmed publisher identity'] : []),
        ...(email === undefined ? ['monitored support/privacy email'] : []),
        ...(demoUrl === undefined ? ['reviewer-accessible complete walkthrough URL'] : []),
      ],
      externalChecksRequired: [
        'verified OpenAI publisher and eligible project',
        'public production endpoint and domain challenge',
        'production OAuth, export and deletion',
        'reviewer account in secure portal form',
        'actual ChatGPT desktop/iOS test cases',
        'portal package/skill/tool scans',
        'final policy attestations',
      ],
      schemaNote:
        'Authentication uses the server extension documented by OpenAI. The bare Agent Plugins MCP schema currently rejects that extension; final OpenAI portal validation is still required.',
      submitted: false,
      published: false,
    },
    null,
    2,
  ),
);
