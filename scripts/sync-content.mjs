import { mkdir, writeFile } from 'node:fs/promises';
import { Buffer } from 'node:buffer';
import { gzipSync } from 'node:zlib';
import { createHash } from 'node:crypto';
const base = 'https://public-api.wordpress.com/wp/v2/sites/aiireland.ie';
await mkdir('content/wordpress', { recursive: true });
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
    totalPages = Number(response.headers.get('x-wp-totalpages'));
    total = Number(response.headers.get('x-wp-total'));
    const data = await response.json();
    if (!Array.isArray(data)) throw Error('Expected collection');
    records.push(...data);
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
  await writeFile(`content/wordpress/${kind}.json.gz`, gzipSync(bytes));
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
await writeFile('content/wordpress/manifest.json', JSON.stringify(manifest, null, 2) + '\n');
console.log(JSON.stringify(manifest));
