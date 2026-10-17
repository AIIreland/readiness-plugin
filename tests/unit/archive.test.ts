// @vitest-environment jsdom
import { describe, expect, it } from 'vitest';
import { archivePage } from '../../apps/worker/src/archive';
import { archiveEntries } from '../../apps/worker/src/archive.generated';
import {
  archiveEntrySchema,
  archiveQuerySchema,
  wordpressContentSchema,
  wordpressTermSchema,
} from '@ai-ireland/contracts';
const html = async (path: string, search = '') => (await archivePage(path, search)?.text()) ?? '';
describe('complete public archive', () => {
  it('includes the complete published snapshot and exposes searchable article, episode and page indexes', async () => {
    expect(archiveEntries.filter((entry) => entry.kind === 'post')).toHaveLength(524);
    expect(archiveEntries.filter((entry) => entry.kind === 'page')).toHaveLength(114);
    expect(archiveEntries.filter((entry) => entry.kind === 'product')).toHaveLength(1);
    expect(new Set(archiveEntries.map((entry) => `${entry.kind}:${String(entry.id)}`)).size).toBe(
      639,
    );
    expect(await html('/library')).toContain('639 results');
    expect(archiveEntries.filter((entry) => entry.protected)).toHaveLength(3);
    expect(await html('/library', 'q=Membership Pack')).toContain('Protected page');
    expect(await html('/news')).toContain('524 results');
    expect(await html('/podcasts')).toContain('Read & listen');
    expect(await html('/news', 'q=Fergal')).toContain('Fergal');
    expect(await html('/news', 'q=no-such-migration-test-term')).toContain('No matches this time');
    expect(await html('/news', 'q=%3Cscript%3Ealert(1)%3C%2Fscript%3E')).not.toContain(
      '<script>alert(1)',
    );
    expect(archivePage('/unknown')).toBeNull();
  });
  it('retains pagination and taxonomy browsing and validates unknown request inputs', async () => {
    expect(await html('/news/page/2/')).toContain('Previous page');
    expect(await html('/library', 'page=2')).toContain('Previous page');
    expect(await html('/category/podcast/')).toContain('Read & listen');
    expect(await html('/category/news/page/2/')).toContain('Previous page');
    expect(await html('/tag/unknown/')).toContain('No matches this time');
    expect(await html('/news', 'category=podcast')).toContain('Read & listen');
    expect(await html('/news', 'tag=unknown')).toContain('No matches this time');
    expect(archivePage('/news', 'page=9999')?.status).toBe(404);
    expect(archivePage('/news', 'page=-1')?.status).toBe(400);
    expect(archivePage('/news', `q=${'x'.repeat(121)}`)?.status).toBe(400);
    expect(archivePage('/library', 'page=36')?.status).toBe(200);
    expect(await html('/library', 'page=36')).not.toContain('Next page');
  });
  it('requires validated content snapshots and bounded search contracts', () => {
    expect(archiveQuerySchema.parse({})).toMatchObject({ q: '', page: 1 });
    expect(archiveEntrySchema.safeParse(archiveEntries[0]).success).toBe(true);
    expect(archiveEntrySchema.safeParse({ id: -1 }).success).toBe(false);
    expect(wordpressContentSchema.safeParse({ id: 0, link: 'bad' }).success).toBe(false);
    expect(wordpressTermSchema.safeParse({ id: 1, slug: 'ai', name: 'AI' }).success).toBe(true);
  });
});
