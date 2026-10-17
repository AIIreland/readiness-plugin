import { test, expect } from '@playwright/test';
import { z } from 'zod';
import { guestDataSchema, guestKeySchema } from '@ai-ireland/contracts';
test('guest completion persists, can be recovered after reload and is deleted with its key', async ({
  page,
}) => {
  await page.goto('/preview');
  await page.getByRole('button', { name: 'Assess myself', exact: true }).click();
  await page.getByRole('button', { name: 'Skip confidence question' }).click();
  for (let index = 0; index < 6; index++) await page.locator('.choices button').first().click();
  await page.getByRole('button', { name: 'Skip confidence question' }).click();
  await expect(page.getByText(/Finishing saves your full answers/)).toBeVisible();
  await page.getByRole('button', { name: 'See my action plan' }).click();
  await expect(page.getByRole('status')).toContainText('have been saved');
  await page.reload();
  await page.getByRole('button', { name: 'Privacy & my data', exact: true }).click();
  await page.getByText('Guest results & recovery', { exact: true }).click();
  await page.getByRole('button', { name: 'Export guest results and recovery key' }).click();
  const backup = page.getByLabel('Guest results backup');
  await expect(backup).toBeVisible();
  const parsed: unknown = JSON.parse(await backup.inputValue());
  const data = guestDataSchema.extend({ recoveryKey: guestKeySchema }).parse(parsed);
  expect(data.assessments).toHaveLength(1);
  await page.getByLabel('Type delete to delete guest results').fill('delete');
  await page.getByRole('button', { name: 'Delete guest results permanently' }).click();
  await expect(page.getByRole('status')).toContainText('Guest results deleted');
  await page.getByLabel('Recovery key', { exact: true }).fill(data.recoveryKey);
  await page.getByRole('button', { name: 'Use recovery key' }).click();
  await page.getByRole('button', { name: 'Export guest results and recovery key' }).click();
  await expect(backup).toBeVisible();
  const erased: unknown = JSON.parse(await backup.inputValue());
  expect(z.object({ assessments: z.array(z.unknown()) }).parse(erased).assessments).toEqual([]);
});
