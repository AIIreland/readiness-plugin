import { expect, test } from '@playwright/test';

test('assessment steps keep the same frame, heading and navigation positions', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  for (const track of ['myself', 'my company']) {
    await page.goto('/preview');
    await page.getByRole('button', { name: new RegExp(`^Assess ${track}`) }).click();
    const dimensions = async () =>
      page.locator('.assessment-step').evaluate((section) => {
        const top = section.getBoundingClientRect().top;
        return {
          height: section.getBoundingClientRect().height,
          heading: (section.querySelector('.step-hero')?.getBoundingClientRect().top ?? 0) - top,
          navigation: (section.querySelector('nav')?.getBoundingClientRect().top ?? 0) - top,
        };
      });
    const optional = await dimensions();
    await page.getByRole('button', { name: 'Skip confidence question' }).click();
    const initial = await dimensions();
    expect(optional.height).toBeLessThan(initial.height - 80);
    for (let step = 0; step < 6; step++) {
      const current = await dimensions();
      expect(Math.abs(current.height - initial.height)).toBeLessThanOrEqual(2);
      expect(Math.abs(current.heading - initial.heading)).toBeLessThanOrEqual(2);
      expect(Math.abs(current.navigation - initial.navigation)).toBeLessThanOrEqual(2);
      await page.locator('.choices button').first().click();
    }
    expect((await dimensions()).height).toBeLessThan(initial.height - 80);
    await page.getByRole('button', { name: 'Skip confidence question' }).click();
    expect((await dimensions()).height).toBeLessThan(initial.height - 20);
  }
});
