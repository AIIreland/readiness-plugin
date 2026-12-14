import { expect, test } from '@playwright/test';
import { horizontalOverflow } from '@kimba-ai/test-support/viewport';
import AxeBuilder from '@axe-core/playwright';

test('stacked dialogs restore focus and skip controls in hidden parents', async ({ page }) => {
  await page.goto('/');
  await page.getByRole('button', { name: 'Review choice' }).click();
  const parent = page.getByRole('dialog', { name: 'Review your choice' });
  await parent.getByRole('button', { name: 'Close', exact: true }).focus();
  await page.keyboard.press('Shift+Tab');
  await expect(parent.getByText('Optional controls', { exact: true })).toBeFocused();
  await page.keyboard.press('Tab');
  await expect(parent.getByRole('button', { name: 'Close', exact: true })).toBeFocused();
  await parent.getByRole('button', { name: 'Inspect details' }).click();
  await expect(page.getByRole('dialog', { name: 'Choice details' })).toBeVisible();
  await page.keyboard.press('Escape');
  await expect(parent).toBeVisible();
  await expect(parent.getByRole('button', { name: 'Inspect details' })).toBeFocused();
  await page.keyboard.press('Escape');
  await expect(page.getByRole('button', { name: 'Review choice' })).toBeFocused();
});

for (const width of [320, 390, 768, 1280]) {
  for (const theme of ['light', 'dark'] as const) {
    test(`shared choices and dialog are accessible at ${width}px in ${theme}`, async ({ page }) => {
      await page.setViewportSize({ width, height: 900 });
      await page.emulateMedia({ colorScheme: theme, reducedMotion: 'reduce' });
      await page.goto('/');
      await expect(page.getByRole('button', { name: /^Europe/ })).toHaveAttribute(
        'aria-pressed',
        'true',
      );
      await page.getByRole('button', { name: /^Global/ }).click();
      await expect(page.getByRole('button', { name: /^Global/ })).toHaveAttribute(
        'aria-pressed',
        'true',
      );
      await expect(page.getByRole('button', { name: /^Europe/ })).toHaveAttribute(
        'aria-pressed',
        'false',
      );
      await page.getByRole('button', { name: 'Review choice' }).click();
      await expect(page.getByRole('dialog', { name: 'Review your choice' })).toBeVisible();
      await page.keyboard.press('Escape');
      await expect(page.getByRole('dialog')).not.toBeVisible();
      await expect(page.getByRole('button', { name: 'Review choice' })).toBeFocused();
      await expect(page.getByRole('button', { name: 'Unavailable action' })).toBeDisabled();
      expect(await horizontalOverflow(page)).toBe(0);
      const accessibility = await new AxeBuilder({ page }).analyze();
      expect(accessibility.violations).toEqual([]);
    });
  }
}
