import { expect, test } from '@playwright/test';
import AxeBuilder from '@axe-core/playwright';
test('image choices remain usable on narrow and magnified screens', async ({ page }, testInfo) => {
  for (const { width, zoom } of [
    { width: 320, zoom: 1 },
    { width: 390, zoom: 2 },
  ]) {
    await page.setViewportSize({ width, height: 740 });
    await page.goto('/preview');
    await page.addStyleTag({ content: `body { zoom: ${String(zoom)}; }` });
    const personal = page.getByRole('button', { name: /^Assess myself/, exact: true });
    const company = page.getByRole('button', { name: /^Assess my company/, exact: true });
    await expect(personal).toBeVisible();
    await expect(company).toBeVisible();
    expect(
      await page.evaluate(
        () => document.documentElement.scrollWidth <= document.documentElement.clientWidth,
      ),
    ).toBe(true);
    expect((await new AxeBuilder({ page }).analyze()).violations).toEqual([]);
    await page.screenshot({
      path: testInfo.outputPath(`welcome-${String(width)}-${String(zoom)}x.png`),
      fullPage: true,
    });
    await company.locator('img').click();
    await expect(page.getByText('Company assessment')).toBeVisible();
    await page.getByRole('button', { name: 'Change assessment' }).click();
    await expect(personal).toBeVisible();
  }
});
test('selected answers remain accessible in light and dark themes', async ({ page }, testInfo) => {
  for (const colorScheme of ['light', 'dark'] as const) {
    await page.emulateMedia({ colorScheme });
    await page.goto('/preview');
    await expect(
      page.getByRole('heading', { name: 'Where would you like to start?' }),
    ).toBeVisible();
    const logo = page.getByRole('img', { name: 'AI Ireland', exact: true });
    await expect(logo).toBeVisible();
    await expect
      .poll(() =>
        logo.evaluate(
          (element) =>
            element instanceof HTMLImageElement && element.complete && element.naturalWidth === 480,
        ),
      )
      .toBe(true);
    for (const name of [/^Assess myself/, /^Assess my company/]) {
      const image = page.getByRole('button', { name, exact: true }).locator('img');
      await expect
        .poll(() =>
          image.evaluate(
            (element) => element instanceof HTMLImageElement && element.naturalWidth > 0,
          ),
        )
        .toBe(true);
    }
    await expect(
      page.getByRole('button', { name: /^Assess myself/, exact: true }),
    ).toHaveAccessibleName('Assess myself');
    expect((await new AxeBuilder({ page }).analyze()).violations).toEqual([]);
    await page.screenshot({ path: testInfo.outputPath(`welcome-${colorScheme}.png`) });
    await page
      .getByRole('button', { name: /^Assess myself/, exact: true })
      .locator('img')
      .click();
    await page.getByRole('button', { name: 'Skip confidence question' }).click();
    for (const name of [
      'I have tried a few things',
      'I include context and refine the answer',
      'I check important claims against reliable sources',
      'I check permissions and tool settings before sharing',
    ])
      await page.getByRole('button', { name, exact: true }).click();
    await page.getByRole('button', { name: 'Back', exact: true }).click();
    await expect(
      page.getByRole('button', { name: 'I check permissions and tool settings before sharing' }),
    ).toHaveAttribute('aria-pressed', 'true');
    expect((await new AxeBuilder({ page }).analyze()).violations).toEqual([]);
    await page.screenshot({
      path: testInfo.outputPath(`question-${colorScheme}.png`),
      fullPage: true,
    });
  }
});
test('a guest completes both assessments, reviews answers and keeps the first result', async ({
  page,
}, testInfo) => {
  await page.goto('/preview');
  await expect(page.getByRole('heading', { name: 'Where would you like to start?' })).toBeVisible();
  expect((await new AxeBuilder({ page }).analyze()).violations).toEqual([]);
  await page.getByRole('button', { name: /^Assess myself/, exact: true }).click();
  await page.getByRole('button', { name: /^2 of 5/ }).click();
  const choices = [
    'I have tried a few things',
    'I include context and refine the answer',
    'I check important claims against reliable sources',
    'I check permissions and tool settings before sharing',
    'I have an appropriate tool and know the rules',
    'I compare quality and effort on a regular task',
  ];
  for (const name of choices) await page.getByRole('button', { name, exact: true }).click();
  await page.getByRole('button', { name: /^4 of 5/ }).click();
  await page.getByLabel('Your task (optional)').fill('Summarising public research');
  await page.getByRole('button', { name: 'See my action plan' }).click();
  await expect(page.getByRole('heading', { name: 'Building', exact: true })).toBeVisible();
  await expect(page.getByRole('heading', { name: 'Your next 30 days' })).toBeVisible();
  expect((await new AxeBuilder({ page }).analyze()).violations).toEqual([]);
  await page.screenshot({ path: testInfo.outputPath('personal-result.png'), fullPage: true });
  await page.getByRole('button', { name: 'Save full answers and plan' }).click();
  await expect(page.getByRole('status')).toContainText('have been saved');
  await expect(page.getByRole('heading', { name: 'Building', exact: true })).toBeVisible();
  await page.getByRole('button', { name: 'Choose another assessment' }).click();
  await page.getByRole('button', { name: /^Assess my company/, exact: true }).click();
  await page.getByRole('button', { name: 'Skip confidence question' }).click();
  for (let index = 0; index < 6; index++)
    await page.getByRole('button', { name: "I'm not sure", exact: true }).click();
  await page.getByRole('button', { name: 'Skip confidence question' }).click();
  await page.getByRole('button', { name: 'See my action plan' }).click();
  await expect(page.getByText('Based on one person’s answers.')).toBeVisible();
  await expect(page.getByRole('heading', { name: 'Your starting point' })).toBeVisible();
  await page.getByRole('button', { name: 'Choose another assessment' }).click();
  await page.getByRole('button', { name: /^Assess myself/, exact: true }).click();
  await expect(page.getByRole('heading', { name: 'Building', exact: true })).toBeVisible();
  await page.getByRole('button', { name: 'Review and edit answers' }).click();
  await expect(page.getByRole('button', { name: 'I have tried a few things' })).toHaveAttribute(
    'aria-pressed',
    'true',
  );
});
test('keyboard access, safe input rejection and recoverable errors', async ({ page }) => {
  await page.goto('/preview');
  await expect(page.getByRole('heading', { name: 'Where would you like to start?' })).toBeFocused();
  await page.keyboard.press('Shift+Tab');
  await expect(page.getByRole('link', { name: /^My assessments/ })).toBeFocused();
  await page.keyboard.press('Shift+Tab');
  await expect(page.getByRole('link', { name: /^Sign in/ })).toBeFocused();
  await page.keyboard.press('Tab');
  await expect(page.getByRole('link', { name: /^My assessments/ })).toBeFocused();
  await page.keyboard.press('Tab');
  await expect(page.getByRole('button', { name: /^Assess myself/, exact: true })).toBeFocused();
  await page.keyboard.press('Enter');
  await page.getByRole('button', { name: 'Skip confidence question' }).click();
  for (let index = 0; index < 6; index++)
    await page.getByRole('button', { name: 'Skip this question' }).click();
  await page.getByRole('button', { name: 'Skip confidence question' }).click();
  await page.getByLabel('Your task (optional)').fill('password: secret');
  await page.getByRole('button', { name: 'See my action plan' }).click();
  await expect(page.getByRole('alert')).toBeVisible();
  await expect(page.getByLabel('Your task (optional)')).toHaveValue('password: secret');
  await page.getByLabel('Your task (optional)').fill('Plan a fictional meeting');
  await page.getByRole('button', { name: 'See my action plan' }).click();
  await expect(page.getByRole('heading', { name: 'Your starting point' })).toBeVisible();
});
test('sign-in opens separately and preserves the current guest assessment', async ({ page }) => {
  await page.goto('/preview');
  await page.getByRole('button', { name: /^Assess myself/, exact: true }).click();
  await page.getByRole('button', { name: 'Skip confidence question' }).click();
  const popupPromise = page.waitForEvent('popup');
  await page.getByRole('link', { name: /^Sign in/ }).click();
  const account = await popupPromise;
  await expect(account).toHaveURL(/\/account\/login$/);
  await expect(
    account.getByRole('heading', { name: 'Sign-in is not available yet' }),
  ).toBeVisible();
  await expect(account.getByRole('link', { name: 'Return to assessment' })).toHaveAttribute(
    'href',
    '/preview',
  );
  await expect(
    page.getByRole('heading', { name: 'How often do you use generative AI?' }),
  ).toBeVisible();
  await account.close();
});
test('public pages and OAuth discovery are available without an account', async ({
  page,
  request,
}) => {
  for (const path of ['/', '/privacy', '/terms', '/support', '/account']) {
    await page.goto(path);
    await expect(page.getByRole('heading', { level: 1 })).toBeVisible();
    expect((await new AxeBuilder({ page }).analyze()).violations).toEqual([]);
  }
  const discovery = await request.get('/.well-known/oauth-protected-resource');
  expect(discovery.ok()).toBe(true);
  expect(await discovery.json()).toMatchObject({ resource: 'http://127.0.0.1:8787' });
});
