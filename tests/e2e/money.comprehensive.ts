import { test, expect } from '@playwright/test';

async function addIncomeSource(page, name: string, month: string) {
  await page.click('text=Add income source');
  await page.fill('[name="income-name"]', name);
  await page.fill('[name="income-month"]', month);
  await page.click('text=Save income source');
}

test('money.comprehensive full workflow', async ({ page }) => {
  await page.goto('/#/money');

  for (const [i, m] of ['2026-01', '2026-02', '2026-03', '2026-01', '2026-02'].entries()) {
    await addIncomeSource(page, `Income ${i + 1}`, m);
  }

  for (let i = 0; i < 50; i++) {
    await page.click('text=Add expense');
    await page.fill('[name="expense-amount"]', String((i % 10) + 1));
    await page.fill('[name="expense-category"]', `Category-${i % 10}`);
    await page.click('text=Save expense');
  }

  await page.click('text=Generate narrative');
  await expect(page.locator('text=confidence')).toBeVisible();

  await page.click('text=Adjust budget');
  await page.fill('[name="budget-adjustment"]', '12');
  await page.click('text=Apply adjustment');

  await page.click('text=Export CSV');
  await page.click('text=Import CSV');

  await expect(page.locator('main')).toBeVisible();
});
