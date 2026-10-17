import { expect, test } from '@playwright/test';
import AxeBuilder from '@axe-core/playwright';

test('public website is accessible, complete and responsive across its main pages', async ({
  page,
}, testInfo) => {
  // This audit visits and runs axe on every public landing page.
  test.setTimeout(60_000);
  for (const path of [
    '/',
    '/workshops',
    '/training',
    '/speaking',
    '/podcast',
    '/research',
    '/about',
    '/membership',
    '/awards',
    '/resources',
    '/contact',
  ]) {
    const response = await page.goto(path);
    expect(response?.status()).toBe(200);
    await expect(page.getByRole('heading', { level: 1 })).toBeVisible();
    expect((await new AxeBuilder({ page }).analyze()).violations).toEqual([]);
    expect(
      await page.evaluate(
        () => document.documentElement.scrollWidth <= document.documentElement.clientWidth,
      ),
    ).toBe(true);
    for (const image of await page.locator('img').all()) {
      await image.scrollIntoViewIfNeeded();
      await expect
        .poll(() =>
          image.evaluate(
            (element) =>
              element instanceof HTMLImageElement && element.complete && element.naturalWidth > 0,
          ),
        )
        .toBe(true);
    }
    await page.evaluate(() => {
      window.scrollTo({ top: 0, behavior: 'instant' });
    });
    if (path === '/')
      await page.screenshot({ path: testInfo.outputPath('website-home-viewport.png') });
    await page.screenshot({
      path: testInfo.outputPath(`website-${path.slice(1) || 'home'}.png`),
      fullPage: true,
    });
  }
  await expect(page.getByRole('link', { name: /^mark@aiireland.ie/ }).first()).toHaveAttribute(
    'href',
    'mailto:mark@aiireland.ie',
  );
});

test('website navigation works with keyboard, at 320px and with reduced motion at 200% zoom', async ({
  page,
}, testInfo) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto('/');
  await page.keyboard.press('Tab');
  await expect(page.getByRole('link', { name: 'Skip to content' })).toBeFocused();
  await page.locator('.site-mobile-menu summary').click();
  const menu = page.getByRole('navigation', { name: 'Mobile navigation' });
  await expect(menu).toBeVisible();
  await menu.getByRole('link', { name: 'Workshops', exact: true }).click();
  await expect(page).toHaveURL(/\/workshops$/);
  await page.getByRole('link', { name: 'AI Ireland home' }).first().click();
  await page.locator('.site-more summary').click();
  await expect(page.getByRole('link', { name: /^Careers/ })).toBeVisible();
  await page.emulateMedia({ reducedMotion: 'reduce' });
  for (const { width, zoom } of [
    { width: 320, zoom: 1 },
    { width: 390, zoom: 2 },
  ]) {
    await page.setViewportSize({ width, height: 844 });
    await page.goto('/');
    await page.addStyleTag({ content: `body { zoom: ${String(zoom)}; }` });
    expect(
      await page.evaluate(
        () => document.documentElement.scrollWidth <= document.documentElement.clientWidth,
      ),
    ).toBe(true);
    expect(
      await page
        .locator('.site-hero-copy')
        .evaluate((element) => getComputedStyle(element).animationName),
    ).toBe('none');
    await page.screenshot({
      path: testInfo.outputPath(`website-${String(width)}-zoom-${String(zoom)}.png`),
      fullPage: true,
    });
  }
});
