// @vitest-environment jsdom
import { readFile } from 'node:fs/promises';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { archiveEntries } from '../../apps/worker/src/archive.generated';

describe('complete generated public content', () => {
  it('renders every imported record with its title, original source and non-executable content', async () => {
    for (const entry of archiveEntries) {
      const html = await readFile(join('dist/public', entry.mirror.slice(1), 'index.html'), 'utf8');
      const document = new DOMParser().parseFromString(html, 'text/html');
      expect(document.querySelector('h1')?.textContent, entry.mirror).toBe(entry.title);
      expect(document.querySelector('.archive-source a')?.getAttribute('href')).toBe(entry.source);
      expect(document.querySelectorAll('script,iframe,object,embed,form')).toHaveLength(0);
      for (const element of document.querySelectorAll('.archive-prose *')) {
        expect(
          Array.from(element.attributes).some((attribute) => attribute.name.startsWith('on')),
        ).toBe(false);
        for (const name of ['href', 'src']) {
          const value = element.getAttribute(name);
          if (value) expect(value).not.toMatch(/^\s*(javascript|data|vbscript):/i);
        }
      }
    }
  }, 30000);
});
