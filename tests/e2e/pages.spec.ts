import { expect, test } from '@playwright/test';
import AxeBuilder from '@axe-core/playwright';
import { accountPage, recordPage } from '../../apps/worker/src/website';
import { saved } from '../fixtures';

test('linked account pages remain accessible in both themes', async ({ page }, testInfo) => {
  const screens = new Map<string, string>([
    ['history', await accountPage([]).text()],
    ['saved', await recordPage(saved()).text()],
  ]);
  await page.route('**/test-styled-pages/*', (route) =>
    route.fulfill({
      contentType: 'text/html',
      body: screens.get(new URL(route.request().url()).pathname.split('/').at(-1) ?? '') ?? '',
    }),
  );
  for (const colorScheme of ['light', 'dark'] as const) {
    await page.emulateMedia({ colorScheme });
    for (const screen of screens.keys()) {
      await page.goto(`/test-styled-pages/${screen}`);
      await expect(page.getByRole('heading', { level: 1 })).toBeVisible();
      expect((await new AxeBuilder({ page }).analyze()).violations).toEqual([]);
    }
    await page.screenshot({ path: testInfo.outputPath(`saved-${colorScheme}.png`) });
  }
});
