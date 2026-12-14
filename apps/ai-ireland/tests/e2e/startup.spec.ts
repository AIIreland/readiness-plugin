import { expect, test } from '@playwright/test';
import { mountStartupHost } from '@kimba-ai/test-support/startup-host';

for (const scenario of ['delayed', 'transient', 'timeout', 'permanent', 'silent'] as const) {
  test(`bundled assessment startup: ${scenario}`, async ({ page }) => {
    test.setTimeout(45000);
    const errors: string[] = [];
    page.on('pageerror', (error) => errors.push(error.message));
    const frame = await mountStartupHost(page, {
      widgetUrl: '/preview',
      scenario,
      initialResult: { content: [], structuredContent: { view: { screen: 'welcome' } } },
    });
    const failed = scenario === 'permanent' || scenario === 'silent';
    if (failed)
      await expect(
        frame.getByText('The connection did not finish. Reopen this assessment to try again.'),
      ).toBeVisible({ timeout: 22000 });
    else {
      await expect(page.locator('body')).toHaveAttribute('data-ready', 'true', { timeout: 10000 });
      await expect(frame.getByRole('button', { name: /^Assess myself/ })).toBeEnabled();
    }

    await expect(page.locator('body')).toHaveAttribute(
      'data-attempts',
      String(failed ? (scenario === 'silent' ? 3 : 1) : scenario === 'delayed' ? 1 : 2),
    );
    await expect(page.locator('body')).toHaveAttribute('data-early-calls', '0');
    if (failed) await expect(page.locator('body')).toHaveAttribute('data-calls', '0');
    expect(errors).toEqual([]);
  });
}
