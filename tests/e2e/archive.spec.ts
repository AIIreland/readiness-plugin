import { expect, test } from '@playwright/test';
import AxeBuilder from '@axe-core/playwright';
import { archiveEntries } from '../../apps/worker/src/archive.generated';

test('complete articles, episodes and pages render in the editorial design', async ({
  page,
}, testInfo) => {
  const post = archiveEntries.find((entry) => entry.kind === 'post' && !entry.episode);
  const episode = archiveEntries.find((entry) => entry.episode);
  const sourcePage = archiveEntries.find(
    (entry) => entry.kind === 'page' && entry.path === '/about/',
  );
  const product = archiveEntries.find((entry) => entry.kind === 'product');
  if (!post || !episode || !sourcePage || !product) throw Error('Content snapshot is incomplete');
  for (const [label, path] of [
    ['news', '/news'],
    ['episodes', '/podcasts'],
    ['library', '/library'],
    ['article', post.path],
    ['episode', episode.path],
    ['source-page', sourcePage.mirror],
    ['workshop-listing', product.mirror],
  ]) {
    if (!path) throw Error('Missing archive route');
    const response = await page.goto(path, { waitUntil: 'domcontentloaded' });
    expect(response?.status()).toBe(200);
    await expect(page.getByRole('heading', { level: 1 })).toBeVisible();
    expect((await new AxeBuilder({ page }).analyze()).violations).toEqual([]);
    expect(
      await page.evaluate(
        () => document.documentElement.scrollWidth <= document.documentElement.clientWidth,
      ),
    ).toBe(true);
    await page.screenshot({ path: testInfo.outputPath(`archive-${label ?? 'page'}-viewport.png`) });
    await page.screenshot({
      path: testInfo.outputPath(`archive-${label ?? 'page'}.png`),
      fullPage: true,
    });
  }
});
test('archive search, pagination and category filters keep the user inside the imported site', async ({
  page,
}) => {
  await page.goto('/podcasts');
  await expect(page.locator('.archive-count')).toContainText('246 results');
  await page.getByRole('searchbox', { name: 'Search the archive' }).fill('Fergal');
  await page.getByRole('button', { name: 'Search', exact: true }).click();
  await expect(page.locator('.archive-result').first()).toContainText('Fergal');
  const destination = await page.locator('.archive-result h2 a').first().getAttribute('href');
  expect(destination).toMatch(/^\/\d{4}\//);
  await page.locator('.archive-result h2 a').first().click();
  await expect(page.locator('div.archive-prose')).toContainText('Intercom');
  await page.goto('/news');
  await page.getByRole('link', { name: 'Next page' }).click();
  await expect(page.locator('.archive-count')).toContainText('Page 2');
  await page.getByLabel('Category', { exact: true }).selectOption('podcast');
  await page.getByRole('button', { name: 'Search', exact: true }).click();
  await expect(page.locator('.archive-count')).toContainText('3 results');
  await expect(page.getByRole('link', { name: 'Previous page' })).toHaveCount(0);
});
