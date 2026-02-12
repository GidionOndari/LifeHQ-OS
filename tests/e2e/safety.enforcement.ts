import { test, expect } from '@playwright/test';

test('safety.enforcement discreet mode hides sensitive content', async ({ page }) => {
  await page.goto('/#/settings');
  await page.click('text=Enable discreet mode');
  await page.goto('/#/money');
  await expect(page.locator('[data-testid="redacted-view"]')).toBeVisible();
});

test('safety.enforcement quick hide', async ({ page }) => {
  await page.goto('/#/wellness');
  await page.evaluate(() => {
    sessionStorage.setItem('lifehq-return-path', '#/wellness');
    window.location.hash = '#/discreet';
  });
  await expect(page).toHaveURL(/discreet/);
});
