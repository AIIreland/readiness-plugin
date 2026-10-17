import { expect, test } from '@playwright/test';
import AxeBuilder from '@axe-core/playwright';

test('the complete personal and company questionnaires render accessibly in both themes', async ({
  page,
}, testInfo) => {
  for (const colorScheme of ['light', 'dark'] as const) {
    await page.emulateMedia({ colorScheme });
    for (const track of ['personal', 'company']) {
      await page.goto('/preview');
      await page
        .getByRole('button', {
          name: track === 'personal' ? /^Assess myself/ : /^Assess my company/,
        })
        .click();
      const capture = async (screen: string) => {
        await expect
          .poll(() =>
            page
              .locator('.step-art img')
              .evaluate((image) => image instanceof HTMLImageElement && image.naturalWidth > 0),
          )
          .toBe(true);
        expect(
          await page.evaluate(
            () => document.documentElement.scrollWidth <= document.documentElement.clientWidth,
          ),
        ).toBe(true);
        expect((await new AxeBuilder({ page }).analyze()).violations).toEqual([]);
        await page.screenshot({
          path: testInfo.outputPath(`${track}-${colorScheme}-${screen}.png`),
          fullPage: true,
        });
      };
      await capture('confidence-before');
      await page.getByRole('button', { name: /^2 of 5/ }).click();
      for (let index = 0; index < 6; index++) {
        await expect(
          page.getByText(`Question ${String(index + 1)} of 6`, { exact: true }),
        ).toBeVisible();
        await capture(`question-${String(index + 1)}`);
        await page.locator('.choices button').nth(2).click();
      }
      await capture('confidence-after');
      await page.getByRole('button', { name: /^4 of 5/ }).click();
      await capture('task');
      await page.getByRole('button', { name: 'Back', exact: true }).click();
      await expect(page.getByRole('button', { name: /^4 of 5/ })).toHaveAttribute(
        'aria-pressed',
        'true',
      );
      await page.getByRole('button', { name: /^4 of 5/ }).click();
      await page.getByLabel('Your task (optional)').fill('Draft a fictional weekly update');
      await page.getByRole('button', { name: 'See my action plan' }).click();
      await expect(page.getByRole('heading', { name: 'Your next 30 days' })).toBeVisible();
      await capture('result');
    }
  }
});

test('questionnaire confidence, answers and task entry reflow at narrow widths and 200% zoom', async ({
  page,
}) => {
  for (const { width, zoom } of [
    { width: 320, zoom: 1 },
    { width: 390, zoom: 2 },
  ]) {
    await page.setViewportSize({ width, height: 740 });
    await page.goto('/preview');
    await page.addStyleTag({ content: `body { zoom: ${String(zoom)}; }` });
    await page.getByRole('button', { name: /^Assess myself/ }).click();
    for (let step = 0; step < 9; step++) {
      expect(
        await page.evaluate(
          () => document.documentElement.scrollWidth <= document.documentElement.clientWidth,
        ),
      ).toBe(true);
      if (step === 0 || step === 7)
        await page.getByRole('button', { name: 'Skip confidence question' }).click();
      else if (step === 8) await expect(page.getByLabel('Your task (optional)')).toBeVisible();
      else await page.locator('.choices button').first().click();
    }
  }
});
