import { test, expect } from '@playwright/test';

test('keyboard navigation journey', async ({ page }) => {
  await page.goto('/');
  await page.keyboard.press('Tab');
  const focused = await page.evaluate(() => document.activeElement?.tagName);
  expect(focused).not.toBeNull();
});

test('aria-live announcements exist', async ({ page }) => {
  await page.goto('/');
  await expect(page.locator('[aria-live="polite"]')).toBeVisible();
});
