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

test('account forms retain the same-origin header required for CSRF protection', async ({
  page,
}) => {
  const response = accountPage([]);
  const body = await response.text();
  await page.route('**/test-account-form', (route) =>
    route.fulfill({ headers: Object.fromEntries(response.headers), body }),
  );
  const submissions: { path: string; origin: string | undefined; body: string | null }[] = [];
  await page.route('**/account/delete', (route) => {
    const request = route.request();
    submissions.push({
      path: new URL(request.url()).pathname,
      origin: request.headers().origin,
      body: request.postData(),
    });
    return route.fulfill({ contentType: 'text/html', body: '<h1>Test receipt</h1>' });
  });
  await page.goto('/test-account-form');
  const expectedOrigin = new URL(page.url()).origin;
  await page.getByText('Delete all AI Ireland account data', { exact: true }).click();
  await page.getByLabel('Type delete to permanently delete your account').fill('delete');
  await page.getByRole('button', { name: 'Delete my account permanently' }).click();
  await expect(page.getByRole('heading', { name: 'Test receipt' })).toBeVisible();
  expect(submissions).toEqual([
    { path: '/account/delete', origin: expectedOrigin, body: 'confirm=delete' },
  ]);
});
