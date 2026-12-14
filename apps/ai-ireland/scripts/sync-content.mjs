import { mkdir, mkdtemp, rename, rm, writeFile } from 'node:fs/promises';
import { resolve, join } from 'node:path';
import { build } from 'esbuild';
import { Buffer } from 'node:buffer';
import { gzipSync } from 'node:zlib';
import { createHash } from 'node:crypto';
const base = 'https://public-api.wordpress.com/wp/v2/sites/aiireland.ie';
const compiled = await build({
  stdin: {
    contents:
      "export { wordpressContentSchema, wordpressTermSchema } from '../../../packages/ai-ireland-contracts/src/index.ts';",
    resolveDir: import.meta.dirname,
    loader: 'ts',
  },
  bundle: true,
  platform: 'node',
  format: 'esm',
  write: false,
});
if (!compiled.outputFiles[0]) throw Error('Could not load content contracts');
const { wordpressContentSchema, wordpressTermSchema } = await import(
  `data:text/javascript;base64,${Buffer.from(compiled.outputFiles[0].contents).toString('base64')}`
);
const files = new Map();
function integerHeader(response, name) {
  const raw = response.headers.get(name);
  if (raw === null || !/^\d+$/.test(raw) || !Number.isSafeInteger(Number(raw)))
    throw Error(`Invalid pagination header: ${name}`);
  return Number(raw);
}
const manifest = {
  site: 'https://aiireland.ie',
  fetchedAt: new Date().toISOString(),
  collections: {},
};
let featuredImages = 0;
for (const kind of ['posts', 'pages', 'product', 'categories', 'tags']) {
  let records = [];
  let page = 1,
    totalPages = 1,
    total = 0;
  do {
    const fields =
      kind === 'posts' || kind === 'pages' || kind === 'product'
        ? '&_embed=author,wp:featuredmedia&_fields=id,link,date,modified,slug,title,content,excerpt,categories,tags,jetpack_featured_media_url,_embedded,_links'
        : '';
    const response = await globalThis.fetch(`${base}/${kind}?per_page=100&page=${page}${fields}`, {
      signal: globalThis.AbortSignal.timeout(60000),
    });
    if (!response.ok) throw Error(`${kind} ${page}: ${response.status}`);
    const pages = integerHeader(response, 'x-wp-totalpages');
    const count = integerHeader(response, 'x-wp-total');
    if ((count > 0 && pages === 0) || (page > 1 && (pages !== totalPages || count !== total)))
      throw Error('Collection changed during refresh: ' + kind);
    totalPages = pages;
    total = count;
    const data = await response.json();
    if (!Array.isArray(data)) throw Error('Expected collection');
    const schema =
      kind === 'categories' || kind === 'tags' ? wordpressTermSchema : wordpressContentSchema;
    records.push(...data.map((record) => schema.parse(record)));
    console.log(kind, page, totalPages, data.length);
    page++;
  } while (page <= totalPages);
  if (records.length !== total) throw Error('Incomplete ' + kind);
  const ids = new Set(records.map((r) => r.id));
  if (ids.size !== records.length) throw Error('Duplicate IDs ' + kind);
  featuredImages += records.filter(
    (record) => record._embedded?.['wp:featuredmedia']?.[0]?.source_url,
  ).length;
  const bytes = Buffer.from(JSON.stringify(records));
  files.set(`${kind}.json.gz`, gzipSync(bytes));
  manifest.collections[kind] = {
    total,
    pages: totalPages,
    sha256: createHash('sha256').update(bytes).digest('hex'),
  };
}
manifest.featuredImages = featuredImages;
manifest.publicContentTypes = { product: 'imported' };
for (const type of ['jetpack-portfolio', 'jp_pay_product', 'wpuf_subscription']) {
  const response = await globalThis.fetch(`${base}/${type}?per_page=1&_fields=id,link,title`, {
    signal: globalThis.AbortSignal.timeout(60000),
  });
  if (!response.ok) throw Error(`Public content audit ${type}: ${response.status}`);
  const data = await response.json();
  if (!Array.isArray(data) || data.length > 0)
    throw Error(`Additional public content needs an importer: ${type}`);
  manifest.publicContentTypes[type] = 0;
}
files.set('manifest.json', JSON.stringify(manifest, null, 2) + '\n');
await mkdir('content', { recursive: true });
const work = await mkdtemp(resolve('content/.wordpress-sync-'));
const next = join(work, 'next');
const previous = join(work, 'previous');
const destination = resolve('content/wordpress');
let preserveBackup = false;
try {
  await mkdir(next);
  for (const [name, bytes] of files) await writeFile(join(next, name), bytes);
  let hadPrevious = true;
  try {
    await rename(destination, previous);
  } catch (error) {
    if (error.code !== 'ENOENT') throw error;
    hadPrevious = false;
  }
  try {
    await rename(next, destination);
  } catch (error) {
    if (hadPrevious) {
      try {
        await rename(previous, destination);
      } catch (restoreError) {
        preserveBackup = true;
        throw new AggregateError(
          [error, restoreError],
          `Snapshot restore failed; the last good snapshot remains at ${previous}`,
        );
      }
    }
    throw error;
  }
} finally {
  if (!preserveBackup) await rm(work, { recursive: true, force: true });
}
console.log(JSON.stringify(manifest));
