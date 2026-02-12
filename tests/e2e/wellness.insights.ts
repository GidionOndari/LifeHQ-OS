import { test, expect } from '@playwright/test';

async function checkIn(page, day: number, trigger: string) {
  await page.click('text=Log check-in');
  await page.fill('[name="checkin-day"]', String(day));
  await page.fill('[name="checkin-trigger"]', trigger);
  await page.click('text=Save check-in');
}

test('wellness.insights comprehensive scenario', async ({ page }) => {
  await page.goto('/#/wellness');

  const triggers = ['stress', 'social', 'boredom'];
  for (let i = 1; i <= 30; i++) {
    await checkIn(page, i, triggers[i % triggers.length]);
  }

  for (let i = 0; i < 5; i++) {
    await page.click('text=Record slip');
    await page.fill('[name="slip-context"]', `context-${i}`);
    await page.click('text=Save slip');
  }

  await page.click('text=Analyze patterns');
  await expect(page.locator('text=confidence')).toBeVisible();
  await expect(page.locator('text=non-judgmental')).toBeVisible();

  await page.click('text=Use freeze token');
  await expect(page.locator('main')).toBeVisible();
});
