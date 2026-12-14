// @vitest-environment jsdom
import { describe, expect, it } from 'vitest';
import { archiveEntries } from '../../apps/worker/src/archive.generated';
import { archivePage } from '../../apps/worker/src/archive';
import { marketingPage, renderMarketingPage } from '../../apps/worker/src/site';
import { marketingPages } from '../../apps/worker/src/site-content';

describe('AI Ireland public website', () => {
  it('serves complete public pages with working local destinations and a restrictive content policy', async () => {
    const appPaths = new Set(['/privacy', '/terms', '/preview', '/account']);
    for (const path of Object.keys(marketingPages)) {
      const response = marketingPage(path);
      expect(response?.status).toBe(200);
      expect(response?.headers.get('Content-Security-Policy')).toBe(
        "default-src 'none'; img-src 'self' data:; style-src 'unsafe-inline'; form-action 'none'; frame-ancestors 'none'; base-uri 'none'",
      );
      const document = new DOMParser().parseFromString((await response?.text()) ?? '', 'text/html');
      expect(document.querySelectorAll('h1')).toHaveLength(1);
      expect(
        document.querySelector('meta[name="description"]')?.getAttribute('content'),
      ).toBeTruthy();
      expect(document.querySelector('main')?.textContent.length).toBeGreaterThan(100);
      expect(document.querySelectorAll('form, script, iframe')).toHaveLength(0);
      for (const link of document.querySelectorAll('a[href]')) {
        const target = new URL(link.getAttribute('href') ?? '', `https://example.test${path}`);
        expect(['https:', 'mailto:']).toContain(target.protocol);
        if (target.origin !== 'https://example.test') continue;
        expect(
          Boolean(marketingPage(target.pathname) ?? archivePage(target.pathname)) ||
            appPaths.has(target.pathname) ||
            archiveEntries.some(
              (entry) => entry.path.replace(/\/$/, '') === target.pathname.replace(/\/$/, ''),
            ),
        ).toBe(true);
        if (target.pathname === path && target.hash)
          expect(document.getElementById(target.hash.slice(1))).not.toBeNull();
      }
      for (const image of document.querySelectorAll('img')) {
        expect(image.getAttribute('src')).toMatch(
          /^(?:\/photos\/[a-z-]+-[a-f0-9]{16}\.webp$|\/brand\/(?:ai-ireland\.png|ai-awards\.webp)$)/,
        );
        expect(image.getAttribute('alt')).toBeTruthy();
        expect(Number(image.getAttribute('width'))).toBeGreaterThan(0);
      }
      const active = document.querySelectorAll('nav[aria-label="Main navigation"] [aria-current]');
      expect(active.length).toBeLessThanOrEqual(1);
    }
  });
  it('accepts trailing slashes while rejecting inherited or unknown keys', async () => {
    expect(await marketingPage('/contact/')?.text()).toContain('mailto:mark@aiireland.ie');
    for (const path of ['/missing', '/__proto__', '/constructor', '/toString', '/<script>'])
      expect(marketingPage(path)).toBeNull();
  });
  it('marks the parent navigation section for content pages and normalises the root path', async () => {
    const response = renderMarketingPage(
      {
        title: 'Research article',
        description: 'A public research article',
        section: 'research',
        content: '<h1>Research article</h1>',
      },
      '/research/article',
    );
    const document = new DOMParser().parseFromString(await response.text(), 'text/html');
    const active = document.querySelector('nav[aria-label="Main navigation"] [aria-current]');
    expect(active?.getAttribute('href')).toBe('/research');
    expect(active?.getAttribute('aria-current')).toBe('location');
    expect(await marketingPage('')?.text()).toBe(await marketingPage('/')?.text());
  });
});
