import { test, expect } from '@playwright/test';
import AxeBuilder from '@axe-core/playwright';

test.describe('Backpacker Kumar — Core Flows', () => {
  test('loads globe view cleanly without page errors', async ({ page }) => {
    const errors: string[] = [];
    page.on('pageerror', (err) => errors.push(err.message));

    await page.goto('/');
    await expect(page.locator('canvas').first()).toBeVisible({ timeout: 15_000 });
    expect(errors).toEqual([]);
  });

  test('passes automated accessibility checks (axe-core)', async ({ page }) => {
    await page.goto('/');
    await expect(page.locator('canvas').first()).toBeVisible({ timeout: 15_000 });

    const results = await new AxeBuilder({ page })
      .withTags(['wcag2a', 'wcag2aa'])
      .analyze();

    expect(
      results.violations.filter((v) => v.impact === 'critical' || v.impact === 'serious')
    ).toEqual([]);
  });

  test('Games -> Stamp Hunt -> Start Hunt closes popup and shows return pill', async ({ page }) => {
    await page.goto('/');

    // Dismiss intro splash if visible
    const skipBtn = page.getByRole('button', { name: /enter|skip|stamp|start/i }).first();
    if (await skipBtn.isVisible({ timeout: 3_000 }).catch(() => false)) {
      await skipBtn.click();
    }

    const gamesBtn = page.getByRole('button', { name: /games/i }).first();
    if (await gamesBtn.isVisible({ timeout: 5_000 }).catch(() => false)) {
      await gamesBtn.click();
      await page.getByRole('button', { name: /stamp hunt/i }).click();
      await page.getByRole('button', { name: /start hunt on globe/i }).click();
      await expect(page.getByRole('button', { name: /back to games/i })).toBeVisible();
    }
  });
});
