import { expect, test } from '@playwright/test';

test('motion is finite, keeps content readable and respects preference changes without losing progress', async ({
  page,
}, testInfo) => {
  await page.emulateMedia({ reducedMotion: 'no-preference' });
  await page.goto('/preview');
  const choice = page.getByRole('button', { name: /^Assess myself/ });
  const style = await choice.evaluate((element) => {
    const css = getComputedStyle(element);
    return {
      duration: parseFloat(css.animationDuration),
      iterations: css.animationIterationCount,
      opacity: css.opacity,
    };
  });
  expect(style.duration).toBeGreaterThan(0);
  expect(style.duration).toBeLessThanOrEqual(0.4);
  expect(style.iterations).toBe('1');
  expect(style.opacity).toBe('1');
  await choice.click();
  await page.getByRole('button', { name: 'Skip confidence question' }).click();
  await expect(
    page.getByRole('heading', { name: 'How often do you use generative AI?' }),
  ).toBeFocused();
  const framePosition = () =>
    page.locator('.assessment-step').evaluate((section) => ({
      height: section.getBoundingClientRect().height,
      navigation:
        (section.querySelector('nav')?.getBoundingClientRect().top ?? 0) -
        section.getBoundingClientRect().top,
    }));
  const initialFrame = await framePosition();
  const transition = await page.locator('.step-content').evaluate((element) => {
    const css = getComputedStyle(element);
    return {
      duration: parseFloat(css.animationDuration),
      iterations: css.animationIterationCount,
      opacity: css.opacity,
    };
  });
  expect(transition.duration).toBeGreaterThan(0);
  expect(transition.duration).toBeLessThanOrEqual(0.2);
  expect(transition.iterations).toBe('1');
  expect(transition.opacity).toBe('1');
  await page.getByRole('button', { name: 'I have tried a few things' }).click();
  await expect(page.locator('.assessment-step')).toHaveAttribute('data-direction', 'forward');
  expect(await framePosition()).toEqual(initialFrame);
  await page.getByRole('button', { name: 'Back', exact: true }).click();
  await expect(page.locator('.assessment-step')).toHaveAttribute('data-direction', 'back');
  expect(await framePosition()).toEqual(initialFrame);
  await page.emulateMedia({ reducedMotion: 'reduce' });
  const motion = () =>
    page.locator('.assessment').evaluate(
      (root) =>
        [...root.querySelectorAll('*'), root].filter((element) => {
          const css = getComputedStyle(element);
          return (
            css.animationName !== 'none' ||
            css.transitionDuration.split(',').some((duration) => parseFloat(duration) > 0)
          );
        }).length,
    );
  expect(await motion()).toBe(0);
  await page.getByRole('button', { name: 'I have tried a few things' }).click();
  await page.getByRole('button', { name: 'Back', exact: true }).click();
  await expect(page.getByRole('button', { name: 'I have tried a few things' })).toHaveAttribute(
    'aria-pressed',
    'true',
  );
  for (let index = 0; index < 6; index++)
    await page.getByRole('button', { name: 'Skip this question', exact: true }).click();
  await page.getByRole('button', { name: 'Skip confidence question' }).click();
  const task = page.getByLabel('Your task (optional)');
  await task.fill('Plan a fictional team workshop');
  await page.emulateMedia({ reducedMotion: 'no-preference' });
  await expect(task).toHaveValue('Plan a fictional team workshop');
  await page.getByRole('button', { name: 'See my action plan' }).click();
  await expect(page.locator('.plan > li')).toHaveCount(3);
  const plans = await page.locator('.plan > li').evaluateAll((elements) =>
    elements.map((element) => ({
      iterations: getComputedStyle(element).animationIterationCount,
      opacity: getComputedStyle(element).opacity,
    })),
  );
  expect(plans.every((plan) => plan.iterations === '1' && plan.opacity === '1')).toBe(true);
  await page.emulateMedia({ reducedMotion: 'reduce' });
  expect(await motion()).toBe(0);
  expect(
    await page.evaluate(
      () => document.documentElement.scrollWidth <= document.documentElement.clientWidth,
    ),
  ).toBe(true);
  await page.screenshot({
    path: testInfo.outputPath('animated-result.png'),
    fullPage: true,
    animations: 'disabled',
  });
});
