import { test, expect } from '@playwright/test';
test('skip link exists', async ({ page }) => { await page.goto('/'); await expect(page.getByText('Skip to content')).toBeVisible(); });
