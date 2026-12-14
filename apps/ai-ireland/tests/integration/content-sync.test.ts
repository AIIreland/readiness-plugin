import { execFile } from 'node:child_process';
import { mkdtemp, mkdir, readFile, readdir, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';
import { promisify } from 'node:util';
import { gunzipSync } from 'node:zlib';
import { afterEach, describe, expect, it } from 'vitest';

const execute = promisify(execFile);
const script = resolve('scripts/sync-content.mjs');
const temporary: string[] = [];
const post = {
  id: 1,
  link: 'https://aiireland.ie/story/',
  date: '2026-10-22T00:00:00',
  modified: '2026-10-22T00:00:00',
  slug: 'story',
  title: { rendered: 'Story' },
  content: { rendered: '<p>Public story</p>' },
  excerpt: { rendered: 'Summary' },
};
afterEach(async () => {
  await Promise.all(temporary.splice(0).map((path) => rm(path, { recursive: true, force: true })));
});
async function fixture(scenario: string) {
  const root = await mkdtemp(join(tmpdir(), 'ai-ireland-content-sync-'));
  temporary.push(root);
  const snapshot = join(root, 'content', 'wordpress');
  await mkdir(snapshot, { recursive: true });
  await writeFile(join(snapshot, 'posts.json.gz'), 'original snapshot');
  await writeFile(join(snapshot, 'manifest.json'), 'original manifest');
  const preload = join(root, 'responses.mjs');
  await writeFile(
    preload,
    `
import fs from 'node:fs/promises';
import { syncBuiltinESMExports } from 'node:module';
const scenario = ${JSON.stringify(scenario)};
const post = ${JSON.stringify(post)};
const rename = fs.rename;
fs.rename = async (source, destination) => {
  if ((scenario === 'commit-failure' && source.endsWith('/next')) || (scenario === 'restore-failure' && (source.endsWith('/next') || source.endsWith('/previous')))) throw new Error('Injected rename failure');
  return rename(source, destination);
};
syncBuiltinESMExports();
globalThis.fetch = async (input) => {
  const url = new URL(input);
  if (url.origin !== 'https://public-api.wordpress.com') throw new Error('Unexpected destination');
  const kind = url.pathname.split('/').at(-1);
  if (scenario === 'download-failure' && kind === 'pages') return new Response('', {status: 503});
  const data = kind === 'posts' || (scenario === 'audit-failure' && kind === 'jetpack-portfolio') ? [post] : [];
  return Response.json(data, {headers: {
    'x-wp-total': String(data.length),
    'x-wp-totalpages': scenario === 'invalid-pagination' ? '-1' : '1',
  }});
};
`,
  );
  return {
    root,
    snapshot,
    run: () => execute(process.execPath, ['--import', preload, script], { cwd: root }),
  };
}
describe('content refresh snapshot integrity', () => {
  it.each([
    ['download-failure', 'pages 1: 503'],
    ['audit-failure', 'Additional public content needs an importer'],
    ['invalid-pagination', 'Invalid pagination header'],
    ['commit-failure', 'Injected rename failure'],
  ])('preserves the last good snapshot after %s', async (scenario, reason) => {
    const { root, snapshot, run } = await fixture(scenario);
    await expect(run()).rejects.toThrow(reason);
    expect(await readFile(join(snapshot, 'posts.json.gz'), 'utf8')).toBe('original snapshot');
    expect(await readFile(join(snapshot, 'manifest.json'), 'utf8')).toBe('original manifest');
    expect(await readdir(join(root, 'content'))).toEqual(['wordpress']);
  });
  it('replaces the complete snapshot only after every collection and audit succeeds', async () => {
    const { root, snapshot, run } = await fixture('success');
    await run();
    expect(gunzipSync(await readFile(join(snapshot, 'posts.json.gz'))).toString()).toBe(
      JSON.stringify([post]),
    );
    expect(await readdir(snapshot)).toEqual([
      'categories.json.gz',
      'manifest.json',
      'pages.json.gz',
      'posts.json.gz',
      'product.json.gz',
      'tags.json.gz',
    ]);
    expect(await readdir(join(root, 'content'))).toEqual(['wordpress']);
  });
  it('retains the backup if the filesystem rejects both installation and restoration', async () => {
    const { root, run } = await fixture('restore-failure');
    await expect(run()).rejects.toThrow(
      'Snapshot restore failed; the last good snapshot remains at',
    );
    const folders = await readdir(join(root, 'content'));
    const recovery = folders.find((name) => name.startsWith('.wordpress-sync-'));
    if (!recovery) throw new Error('Missing recovery directory');
    expect(
      await readFile(join(root, 'content', recovery, 'previous', 'posts.json.gz'), 'utf8'),
    ).toBe('original snapshot');
  });
  it('supports an initial refresh without a previous snapshot', async () => {
    const { snapshot, run } = await fixture('success');
    await rm(snapshot, { recursive: true });
    await run();
    expect(gunzipSync(await readFile(join(snapshot, 'posts.json.gz'))).toString()).toBe(
      JSON.stringify([post]),
    );
  });
});
