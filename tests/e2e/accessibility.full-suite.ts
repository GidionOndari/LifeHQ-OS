import { test, expect, type Page } from '@playwright/test';

const routes = ['/', '/habits', '/money', '/budget', '/rhythm', '/goals', '/vault', '/wellness', '/reports', '/settings', '/onboarding', '/lock'];

async function verifyFocusTrap(page: Page, dialogSelector: string) {
  const dialog = page.locator(dialogSelector);
  await expect(dialog).toBeVisible();
  const focusable = await dialog.$$eval(
    'button, [href], input, select, textarea, [tabindex]:not([tabindex="-1"])',
    (els) => els.length
  );
  for (let i = 0; i < Math.max(2, focusable * 2); i++) {
    await page.keyboard.press('Tab');
    const isInDialog = await page.evaluate(() => document.activeElement?.closest('[role="dialog"]') !== null);
    if (i > focusable) expect(isInDialog).toBe(true);
  }
}

async function verifyLiveAnnouncement(page: Page, triggerAction: () => Promise<void>, expectedMessage: RegExp) {
  const liveRegion = page.locator('[aria-live="polite"], [aria-live="assertive"]').first();
  await triggerAction();
  await expect(liveRegion).toContainText(expectedMessage, { timeout: 1000 });
  const ariaLive = await liveRegion.getAttribute('aria-live');
  expect(['polite', 'assertive']).toContain(ariaLive);
}

for (const route of routes) {
  test(`Accessibility: ${route}`, async ({ page }) => {
    await page.goto(`/#${route}`);
    await page.waitForSelector('main');
    const hasMain = await page.locator('main').count();
    expect(hasMain).toBeGreaterThan(0);
  });
}

test('Editable table keyboard navigation', async ({ page }) => {
  await page.goto('/#/money');
  await page.waitForSelector('[role="grid"]');
  await page.keyboard.press('Tab');
  await page.keyboard.press('ArrowDown');
  await page.keyboard.press('Enter');
  await page.keyboard.type('100');
  await page.keyboard.press('Tab');
  const announcement = await page.textContent('[aria-live="polite"]');
  expect((announcement ?? '').toLowerCase()).toContain('edited');
});

test('Modal dialog accessibility focus trap', async ({ page }) => {
  await page.goto('/#/settings');
  await page.click('button');
  await verifyFocusTrap(page, '[role="dialog"]');
  await page.keyboard.press('Escape');
});

test('Toast messages announced', async ({ page }) => {
  await page.goto('/#/habits');
  await verifyLiveAnnouncement(page, async () => page.click('button'), /./);
});
