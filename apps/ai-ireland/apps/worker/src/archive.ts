import type { z } from 'zod';
import type { ArchiveEntry } from '@ai-ireland/contracts';
import { archiveQuerySchema } from '@ai-ireland/contracts';
import { archiveEntries } from './archive.generated';
import { escapeHtml } from './html';
import { renderMarketingPage } from './site';

const size = 18;
const searchableEntries = archiveEntries.map((entry) => ({
  entry,
  search:
    `${entry.title} ${entry.excerpt} ${entry.author} ${entry.categories.map((term) => term.name).join(' ')}`.toLocaleLowerCase(
      'en-IE',
    ),
}));
const categories = Array.from(
  new Map(
    archiveEntries.flatMap((entry) => entry.categories.map((term) => [term.slug, term])),
  ).values(),
).sort((a, b) => a.name.localeCompare(b.name));
export function archivePage(path: string, search = ''): Response | null {
  const normalized = path.replace(/\/$/, '');
  const taxonomy = /^\/(category|tag)\/([^/]+)(?:\/page\/(\d+))?$/.exec(normalized);
  const paged = /^\/(news|podcasts|library)(?:\/page\/(\d+))?$/.exec(normalized);
  if (!taxonomy && !paged) return null;
  const parsed = parseQuery(search, taxonomy, paged);
  if (!parsed.success)
    return new Response(
      'Please use a search of at most 120 characters and a positive page number.',
      { status: 400 },
    );
  const { q, page, category, tag } = parsed.data;
  const mode = paged?.[1] ?? 'news';
  const matches = filterEntries(mode, parsed.data);
  const pages = Math.max(1, Math.ceil(matches.length / size));
  if (page > pages) return new Response('This archive page does not exist.', { status: 404 });
  const { title, label } = archiveHeading(mode);
  const base = archiveBase(taxonomy, mode);
  const link = (number: number) => {
    const query = new URLSearchParams({ q, category, tag, page: String(number) });
    return `${base}?${query.toString()}`;
  };
  const listing = matches
    .slice((page - 1) * size, page * size)
    .map(
      (entry) =>
        `<article class="archive-result"><p class="site-kicker">${entryLabel(entry)} · <time datetime="${escapeHtml(entry.date)}">${escapeHtml(entry.date.slice(0, 10))}</time></p><h2><a href="${escapeHtml(entry.kind !== 'post' ? entry.mirror : entry.path)}">${escapeHtml(entry.title)}</a></h2><p>${escapeHtml(entry.excerpt)}</p><a class="site-text-link" href="${escapeHtml(entry.kind !== 'post' ? entry.mirror : entry.path)}">${entry.episode ? 'Read & listen' : 'Read more'} <span aria-hidden="true">→</span></a></article>`,
    )
    .join('');
  const response = renderMarketingPage(
    {
      title: label,
      description: `Browse the full AI Ireland ${mode === 'podcasts' ? 'podcast' : 'content'} archive.`,
      section: mode === 'podcasts' ? 'podcast' : 'research',
      content: `<section class="site-page-intro site-wrap"><p class="site-kicker">${label}</p><h1>${title}</h1><p class="site-intro">Explore the full archive. Search for a person, topic or idea, or follow your curiosity.</p><div class="site-actions"><a href="/news">All articles</a><a href="/podcasts">All podcast episodes</a><a href="/library">All publications &amp; pages</a></div></section><section class="site-wrap archive-browser"><form class="archive-search" role="search" method="get" action="/${mode}"><div><label for="archive-search">Search the archive</label><input id="archive-search" name="q" type="search" value="${escapeHtml(q)}" maxlength="120" placeholder="A topic, person or idea"></div><div><label for="archive-category">Category</label><select id="archive-category" name="category"><option value="">All categories</option>${categories.map((term) => `<option value="${escapeHtml(term.slug)}"${category === term.slug ? ' selected' : ''}>${escapeHtml(term.name)}</option>`).join('')}</select></div>${tag !== '' ? `<input type="hidden" name="tag" value="${escapeHtml(tag)}">` : ''}<button class="site-button" type="submit">Search <span aria-hidden="true">→</span></button></form><p class="archive-count">${String(matches.length)} results · Page ${String(page)} of ${String(pages)}${tag !== '' ? ` · Topic: ${escapeHtml(tag)}` : ''}</p>${listing !== '' ? listing : '<div class="site-note"><h2>No matches this time.</h2><p>Try a broader phrase or choose another category.</p><a href="/library">Browse the complete library</a></div>'}<nav class="archive-pagination" aria-label="Archive pages">${page > 1 ? `<a href="${escapeHtml(link(page - 1))}" rel="prev">← Previous page</a>` : '<span></span>'}${page < pages ? `<a href="${escapeHtml(link(page + 1))}" rel="next">Next page →</a>` : '<span></span>'}</nav></section>`,
    },
    `/${mode}`,
  );
  const headers = new Headers(response.headers);
  headers.set(
    'Content-Security-Policy',
    "default-src 'none'; img-src 'self' data:; style-src 'unsafe-inline'; form-action 'self'; frame-ancestors 'none'; base-uri 'none'",
  );
  return new Response(response.body, { headers });
}

function parseQuery(
  search: string,
  taxonomy: RegExpExecArray | null,
  paged: RegExpExecArray | null,
) {
  const params = new URLSearchParams(search);
  return archiveQuerySchema.safeParse({
    q: params.get('q') ?? '',
    page: params.get('page') ?? taxonomy?.[3] ?? paged?.[2] ?? 1,
    category: taxonomy?.[1] === 'category' ? taxonomy[2] : (params.get('category') ?? ''),
    tag: taxonomy?.[1] === 'tag' ? taxonomy[2] : (params.get('tag') ?? ''),
  });
}
function filterEntries(
  mode: string,
  { q, category, tag }: z.infer<typeof archiveQuerySchema>,
): ArchiveEntry[] {
  const needle = q.toLocaleLowerCase('en-IE');
  return searchableEntries
    .filter(
      ({ entry, search }) =>
        (mode === 'library' || entry.kind === 'post') &&
        (mode !== 'podcasts' || entry.episode) &&
        (category === '' || entry.categories.some((term) => term.slug === category)) &&
        (tag === '' || entry.tags.some((term) => term.slug === tag)) &&
        (needle === '' || search.includes(needle)),
    )
    .map(({ entry }) => entry);
}
function archiveHeading(mode: string): { title: string; label: string } {
  if (mode === 'podcasts') return { title: 'Every conversation.', label: 'The AI Ireland Podcast' };
  if (mode === 'library')
    return { title: 'The complete library.', label: 'The complete AI Ireland site' };
  return { title: 'Ideas, stories & experience.', label: 'News & insights' };
}
function entryLabel(entry: ArchiveEntry): string {
  if (entry.episode) return 'Podcast';
  if (entry.protected) return 'Protected page';
  if (entry.kind === 'page') return 'Page';
  return entry.kind === 'product' ? 'Workshop' : 'Article';
}

function archiveBase(taxonomy: RegExpExecArray | null, mode: string): string {
  return taxonomy ? `/${taxonomy[1] ?? ''}/${taxonomy[2] ?? ''}` : `/${mode}`;
}
