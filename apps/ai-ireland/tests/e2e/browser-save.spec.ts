import { test, expect } from '@playwright/test';
import { saveInputSchema } from '@ai-ireland/contracts';
import type { SaveInput } from '@ai-ireland/contracts';
import { evaluate } from '@ai-ireland/domain';

test('completion saves as a guest and later sign-in links only on explicit Save', async ({
  page,
  context,
}) => {
  let signedIn = false;
  const requests: SaveInput[] = [];
  await context.route('**/account/login', async (route) => {
    signedIn = true;
    await route.fulfill({ contentType: 'text/html', body: '<h1>Sign-in complete</h1>' });
  });
  await page.route('**/account/save', async (route) => {
    const input = saveInputSchema.parse(route.request().postDataJSON());
    requests.push(input);
    await route.fulfill({
      status: 200,
      headers: { 'X-AI-Ireland-Account-Saved': String(signedIn) },
      json: {
        id: crypto.randomUUID(),
        createdAt: new Date().toISOString(),
        assessment: input.assessment,
        result: evaluate(input.assessment),
      },
    });
  });
  await page.goto('/preview');
  await page.getByRole('button', { name: 'Assess myself', exact: true }).click();
  await page.getByRole('button', { name: 'Skip confidence question' }).click();
  for (let index = 0; index < 6; index++) await page.locator('.choices button').first().click();
  await page.getByRole('button', { name: 'Skip confidence question' }).click();
  await page.getByLabel('Your task (optional)').fill('Draft a fictional team update');
  await page.getByRole('button', { name: 'See my action plan' }).click();
  await expect(page.getByRole('status')).toContainText('have been saved');
  const popup = page.waitForEvent('popup');
  await page.getByRole('link', { name: 'Sign in (opens in a new tab)' }).click();
  const login = await popup;
  await expect(login.getByRole('heading')).toHaveText('Sign-in complete');
  await login.close();
  expect(requests).toHaveLength(1);
  await page.getByRole('button', { name: 'Save full answers and plan' }).click();
  await expect(page.getByRole('status')).toContainText('have been saved');
  expect(requests).toHaveLength(2);
  expect(requests[1]).toEqual(requests[0]);
  expect(requests[1]?.assessment.painPoint).toBe('Draft a fictional team update');
});
