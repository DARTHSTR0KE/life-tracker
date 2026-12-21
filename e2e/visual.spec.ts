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

    // Desktop floating panel (Phase 3), as the Windows app's panel window shows it.
    // The panel fills its window, so use the window's fixed size (PANEL_SIZE.expanded).
    test('panel', async ({ page }) => {
      await page.setViewportSize({ width: 360, height: 640 });
      await page.goto('/panel.html');
      await page.getByRole('main', { name: 'Floating panel' }).waitFor();
      await page.getByText('Step 1 of 3').or(page.getByText('Phase 1 of 3')).waitFor();
      await page.evaluate(() => document.fonts.ready);
      await expect(page.getByRole('main', { name: 'Floating panel' })).toHaveScreenshot(`${theme}-panel.png`);
      await page.getByRole('button', { name: 'Shrink to a pill' }).click();
      const expand = page.getByRole('button', { name: 'Expand panel' });
      await expand.waitFor();
      await expect(expand.locator('..')).toHaveScreenshot(`${theme}-panel-pill.png`);
      await page.getByRole('button', { name: 'Expand panel' }).click();
    });
  });
}
