import { test, expect } from '@playwright/test';

test('onboarding to habit to export path', async ({ page }) => {
  await page.goto('/');
  await page.getByText('Habits').click();
  await expect(page.getByText('Habit Ecosystem')).toBeVisible();
  await page.getByText('Studio').click();
  await expect(page.getByText('Data Management')).toBeVisible();
});

test('offline to reconnect path', async ({ page, context }) => {
  await page.goto('/');
  await context.setOffline(true);
  await page.reload();
  await expect(page.locator('body')).toBeVisible();
  await context.setOffline(false);
});
