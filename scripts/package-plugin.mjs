import { URL } from 'node:url';
import { cp, mkdir, readFile, rm, writeFile } from 'node:fs/promises';
import { resolve } from 'node:path';
import { execFileSync } from 'node:child_process';
const { values } = await import('node:util').then(({ parseArgs }) =>
  parseArgs({
    options: {
      origin: { type: 'string' },
      publisher: { type: 'string' },
      email: { type: 'string' },
    },
  }),
);
const origin = new URL(values.origin ?? 'https://invalid.example');
if (
  origin.protocol !== 'https:' ||
  origin.hostname.endsWith('.example') ||
  origin.pathname !== '/' ||
  origin.search ||
  origin.hash ||
  !values.publisher ||
  !values.email
)
  throw new Error(
    'Provide --origin https://your-real-domain --publisher "Legal publisher name" --email support@your-real-domain.',
  );
const folder = resolve('dist/plugin');
await rm(folder, { recursive: true, force: true });
await mkdir(folder, { recursive: true });
await cp('plugin/skills', `${folder}/skills`, { recursive: true });
const { version } = JSON.parse(await readFile('package.json', 'utf8'));
const manifest = {
  $schema: 'https://agent-plugins.org/schemas/1.0.0/plugin.schema.json',
  name: 'ai-ireland',
  version,
  description:
    'Understand your generative AI readiness and build confidence with a practical 30-day action plan.',
  author: { name: values.publisher, email: values.email, url: origin.origin },
  homepage: origin.origin,
  keywords: ['ai-readiness', 'learning', 'productivity'],
  extensions: {
    'com.openai': {
      onboardingSkill: './skills/setup/SKILL.md',
      interface: {
        displayName: 'AI Ireland',
        shortDescription: 'Find your starting point with everyday AI.',
        longDescription:
          'Assess yourself or your company in about five minutes per track. Get a directional readiness stage, useful exercises, and three practical actions. Guests receive complete results; optional accounts save full answers and plans.',
        developerName: values.publisher,
        category: 'Productivity',
        capabilities: ['Read', 'Write'],
        websiteURL: origin.origin,
        privacyPolicyURL: `${origin.origin}/privacy`,
        termsOfServiceURL: `${origin.origin}/terms`,
        defaultPrompt: [
          'Help me assess my personal AI readiness.',
          'Help me assess my company’s AI readiness.',
        ],
      },
    },
  },
};
const mcp = {
  $schema: 'https://agent-plugins.org/schemas/1.0.0/mcp.schema.json',
  mcpServers: {
    'ai-ireland': {
      type: 'streamable-http',
      url: `${origin.origin}/mcp`,
      extensions: { 'com.openai': { auth: { type: 'mixed', client: { mode: 'cimd' } } } },
    },
  },
};
await writeFile(`${folder}/plugin.json`, JSON.stringify(manifest, null, 2));
await writeFile(`${folder}/mcp.json`, JSON.stringify(mcp, null, 2));
const archive = resolve('dist/ai-ireland-plugin.zip');
await rm(archive, { force: true });
execFileSync('zip', ['-r', archive, 'plugin.json', 'mcp.json', 'skills'], {
  cwd: folder,
  stdio: 'inherit',
});
