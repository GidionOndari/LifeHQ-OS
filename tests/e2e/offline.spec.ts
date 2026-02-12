import { test, expect } from '@playwright/test';
test('offline fallback', async ({ page, context }) => { await context.setOffline(true); await page.goto('/offline.html'); await expect(page.getByText('LifeHQ Offline')).toBeVisible(); });
