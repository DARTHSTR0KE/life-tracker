import { expect, test } from '@playwright/test';

// A fixed morning so the date, streak and "done by" lines never change between runs.
const NOW = new Date('2026-12-18T10:30:00+05:30');

const screens = [
  ['today', '#/'],
  ['tasks', '#/tasks'],
  ['new-task', '#/tasks/new'],
  ['books', '#/books'],
  ['shop', '#/shop'],
  ['achievements', '#/achievements'],
  ['settings', '#/settings'],
] as const;

for (const theme of ['vice', 'firstlight'] as const) {
  test.describe(theme, () => {
    test.beforeEach(async ({ page }) => {
      await page.clock.setFixedTime(NOW);
      await page.addInitScript((t) => localStorage.setItem('lt-theme', JSON.stringify({ state: { theme: t }, version: 0 })), theme);
      await page.goto('/');
      await page.waitForFunction(() => 'seedDemo' in ((window as unknown as { __lt?: object }).__lt ?? {}));
      await page.evaluate(() => (window as unknown as { __lt: { seedDemo: () => Promise<void> } }).__lt.seedDemo());
    });

    for (const [name, hash] of screens) {
      test(name, async ({ page }) => {
        await page.goto(`/${hash}`);
        await page.locator('h1').first().waitFor();
        await page.evaluate(() => document.fonts.ready);
        await expect(page).toHaveScreenshot(`${theme}-${name}.png`);
      });
    }
  });
}
