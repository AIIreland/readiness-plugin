import { build } from 'esbuild';
import { readFile, writeFile, mkdir, rm, copyFile } from 'node:fs/promises';
import { gunzipSync } from 'node:zlib';
import { createHash } from 'node:crypto';
import { resolve, dirname } from 'node:path';
import { URL, pathToFileURL } from 'node:url';
import { JSDOM } from 'jsdom';
import { readMarketingArtwork } from './marketing-artwork.mjs';
await mkdir('dist/site-build', { recursive: true });
await build({
  entryPoints: {
    contracts: '../../packages/ai-ireland-contracts/src/content.ts',
    sanitizer: 'apps/worker/src/content-html.ts',
    site: 'apps/worker/src/site.ts',
  },
  bundle: true,
  platform: 'node',
  format: 'esm',
  outdir: 'dist/site-build',
});
const { wordpressContentSchema, wordpressTermSchema, archiveEntrySchema } = await import(
  pathToFileURL(resolve('dist/site-build/contracts.js'))
);
const { sanitizeContent, safeImageUrl } = await import(
  pathToFileURL(resolve('dist/site-build/sanitizer.js'))
);
const { renderMarketingPage } = await import(pathToFileURL(resolve('dist/site-build/site.js')));
const manifest = JSON.parse(await readFile('content/wordpress/manifest.json', 'utf8'));
async function collection(name, schema) {
  const bytes = gunzipSync(await readFile(`content/wordpress/${name}.json.gz`));
  if (createHash('sha256').update(bytes).digest('hex') !== manifest.collections[name].sha256)
    throw Error('Snapshot checksum mismatch: ' + name);
  const data = JSON.parse(bytes);
  if (data.length !== manifest.collections[name].total)
    throw Error('Snapshot count mismatch: ' + name);
  return data.map((row) => schema.parse(row));
}
const categories = await collection('categories', wordpressTermSchema);
const tags = await collection('tags', wordpressTermSchema);
const records = [];
for (const kind of ['posts', 'pages', 'product'])
  for (const record of await collection(kind, wordpressContentSchema))
    records.push({
      kind: kind === 'posts' ? 'post' : kind === 'pages' ? 'page' : 'product',
      record,
    });
const known = new Set(
  records.map(({ record }) => new URL(record.link).pathname.replace(/\/$/, '') || '/'),
);
const entries = [];
const routes = [];
const sourceText = (html) => JSDOM.fragment(html).textContent.trim().replace(/\s+/g, ' ');
const destination = resolve('dist/public');
await rm(destination, { recursive: true, force: true });
await mkdir(destination, { recursive: true });
await mkdir(resolve(destination, 'photos'), { recursive: true });
for (const artwork of await readMarketingArtwork())
  await writeFile(resolve(destination, artwork.path.slice(1)), artwork.bytes);
await mkdir(resolve(destination, 'brand'), { recursive: true });
await copyFile('apps/shared/ai-ireland-logo.png', resolve(destination, 'brand/ai-ireland.png'));
await copyFile(
  'apps/worker/assets/ai-awards-logo.webp',
  resolve(destination, 'brand/ai-awards.webp'),
);
await mkdir(resolve(destination, 'review'), { recursive: true });
await copyFile(
  'docs/submission/media/ai-ireland-walkthrough-20261022.mp4',
  resolve(destination, 'review/ai-ireland-walkthrough-20261022.mp4'),
);

for (const { kind, record } of records) {
  const url = new URL(record.link);
  if (
    url.hostname !== 'aiireland.ie' ||
    url.pathname.split('/').some((part) => part === '.' || part === '..')
  )
    throw Error('Unexpected source URL');
  const path = url.pathname;
  const mirror = `/archive/${kind === 'page' ? 'pages' : kind === 'post' ? 'posts' : 'products'}/${record.id}/`;
  const terms = (ids) =>
    categories
      .filter((term) => (ids ?? []).includes(term.id))
      .map(({ slug, name }) => ({ slug, name: sourceText(name) }));
  const cat = terms(record.categories);
  const title = sourceText(record.title.rendered);
  const entry = archiveEntrySchema.parse({
    id: record.id,
    kind,
    path,
    mirror,
    title,
    date: record.date,
    excerpt: sourceText(record.excerpt.rendered).slice(0, 340),
    source: record.link,
    author: record._embedded?.author?.[0]?.name ?? 'AI Ireland',
    episode:
      kind === 'post' &&
      (/\b(?:e|episode)\s*\d+\b/i.test(title) || cat.some((term) => term.slug.includes('podcast'))),
    protected: record.content.protected === true,
    categories: cat,
    tags: tags
      .filter((term) => (record.tags ?? []).includes(term.id))
      .map(({ slug, name }) => ({ slug, name: sourceText(name) })),
  });
  const fragment = JSDOM.fragment(record.content.rendered);
  const firstHeading = fragment.querySelector('h1,h2');
  if (firstHeading && firstHeading.textContent.trim().replace(/\s+/g, ' ') === title)
    firstHeading.remove();
  const sourceCharacters = fragment.textContent.length;
  const html = sanitizeContent(fragment, record.link, known);
  const escape = (value) => value.replace(/[&<>"']/g, (char) => `&#${char.charCodeAt(0)};`);
  const readable = entry.protected
    ? `<section class="site-note"><h2>Protected publication</h2><p>This publication is password-protected on AI Ireland. Its private contents are not part of the public snapshot.</p><a href="${escape(record.link)}">Open the protected original ↗</a></section>`
    : html.trim()
      ? html
      : `<section class="site-note"><h2>Continue on AI Ireland</h2><p>This source page is provided by an interactive template. Open the original to use its features.</p><a href="${escape(record.link)}">Open the original page ↗</a></section>`;
  const featured = record._embedded?.['wp:featuredmedia']?.[0];
  const featuredUrl = safeImageUrl(
    record.jetpack_featured_media_url || featured?.source_url || '',
    record.link,
  );
  const featuredHtml =
    (record.jetpack_featured_media_url || featured?.source_url) &&
    featuredUrl &&
    !html.includes(featuredUrl.href)
      ? `<figure class="archive-featured"><img src="${escape(featuredUrl.href)}" alt="${escape(featured?.alt_text || title)}" loading="eager" decoding="async"></figure>`
      : '';
  const sourceNotice =
    '<aside class="archive-source"><p>From the AI Ireland archive. Original forms, interactive tools and recordings remain available on the source page.</p><a href="' +
    escape(record.link) +
    '">Open the original publication ↗</a></aside>';
  const response = renderMarketingPage(
    {
      title,
      description: entry.excerpt.slice(0, 150),
      section: entry.episode ? 'podcast' : 'research',
      content: `<article class="site-wrap archive-article"><header class="archive-article-header"><p class="site-kicker">AI Ireland / ${entry.episode ? 'Podcast' : kind === 'page' ? 'Page' : kind === 'product' ? 'Workshop' : 'Journal'}</p><h1>${escape(title)}</h1><p class="archive-byline">${escape(entry.author)} · <time datetime="${escape(entry.date)}">${escape(entry.date.slice(0, 10))}</time></p><nav class="archive-terms" aria-label="Publication categories">${cat.map((term) => `<a href="/category/${escape(term.slug)}/">${escape(term.name)}</a>`).join('')}</nav></header>${featuredHtml}<div class="archive-prose">${readable}</div><nav class="archive-prose archive-terms" aria-label="Publication topics">${entry.tags.map((term) => `<a href="/tag/${escape(term.slug)}/">${escape(term.name)}</a>`).join('')}</nav>${sourceNotice}<p class="archive-back"><a href="${entry.episode ? '/podcasts' : kind !== 'post' ? '/library' : '/news'}">← Back to ${entry.episode ? 'podcast episodes' : kind !== 'post' ? 'the complete library' : 'articles'}</a></p></article>`,
    },
    entry.episode ? '/podcast' : '/research',
  );
  const rendered = await response.text();
  for (const route of new Set([path, mirror])) {
    const clean = decodeURI(route).replace(/^\/+|\/+$/g, '');
    if (clean.split('/').some((part) => part === '..') || clean.includes('\\'))
      throw Error('Unsafe path');
    const file = resolve(destination, clean, 'index.html');
    if (!file.startsWith(destination + '/')) throw Error('Path outside archive');
    await mkdir(dirname(file), { recursive: true });
    await writeFile(file, rendered);
  }
  entries.push(entry);
  routes.push({
    id: record.id,
    kind,
    path,
    mirror,
    title,
    sourceCharacters,
    renderedCharacters: sourceText(html).length,
    protected: entry.protected,
  });
}
entries.sort((a, b) => b.date.localeCompare(a.date) || b.id - a.id);
await writeFile(
  'apps/worker/src/archive.generated.ts',
  `// Generated by scripts/build-site.mjs.\nimport type { ArchiveEntry } from '@ai-ireland/contracts';\nexport const archiveEntries: ArchiveEntry[] = ${JSON.stringify(entries)};\n`,
);
await writeFile(
  'dist/public/archive-manifest.json',
  JSON.stringify(
    {
      snapshot: manifest.fetchedAt,
      posts: entries.filter((e) => e.kind === 'post').length,
      pages: entries.filter((e) => e.kind === 'page').length,
      products: entries.filter((e) => e.kind === 'product').length,
      episodes: entries.filter((e) => e.episode).length,
      routes,
    },
    null,
    2,
  ),
);
console.log(
  JSON.stringify({
    posts: entries.filter((e) => e.kind === 'post').length,
    pages: entries.filter((e) => e.kind === 'page').length,
    episodes: entries.filter((e) => e.episode).length,
    generatedPages: records.length,
  }),
);
