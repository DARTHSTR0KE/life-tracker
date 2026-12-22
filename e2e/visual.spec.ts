import { expect, test } from '@playwright/test';

// A fixed morning so the date, streak and "done by" lines never change between runs.
const NOW = new Date('2026-12-18T10:30:00+05:30');

const screens = [
  ['today', '#/'],
  ['tasks', '#/tasks'],
  ['new-task', '#/tasks/new'],
  ['books', '#/books'],
  ['games', '#/games'],
  ['shop', '#/shop'],
  ['achievements', '#/achievements'],
  ['settings', '#/settings'],
] as const;

for (const theme of ['vice', 'firstlight', 'skyline', 'frontier'] as const) {
  test.describe(theme, () => {
    test.beforeEach(async ({ page }) => {
      await page.clock.setFixedTime(NOW);
      await page.addInitScript((t) => localStorage.setItem('lt-theme', JSON.stringify({ state: { theme: t }, version: 0 })), theme);
      await page.goto('/');
      await page.waitForFunction(() => 'seedDemo' in ((window as unknown as { __lt?: object }).__lt ?? {}));
      await page.evaluate(() => (window as unknown as { __lt: { seedDemo: () => Promise<void> } }).__lt.seedDemo());
    });

    // The three themes with a More tab (Phase 4c).
    if (theme !== 'vice') {
      test('more', async ({ page }) => {
        await page.goto('/#/more');
        await page.locator('h1').first().waitFor();
        await page.evaluate(() => document.fonts.ready);
        await expect(page).toHaveScreenshot(`${theme}-more.png`);
      });
    }

    // Character moments (Phase 4c): the habit celebration sheet and the morning greeting.
    test('moment-habit', async ({ page }) => {
      await page.goto('/#/');
      await page.getByRole('button', { name: /^Plank:/ }).click();
      await page.getByRole('dialog', { name: /Plank/ }).waitFor();
      await page.evaluate(() => document.fonts.ready);
      await expect(page).toHaveScreenshot(`${theme}-moment-habit.png`);
    });

    test('moment-greeting', async ({ page }) => {
      await page.evaluate(() => localStorage.removeItem('lt-last-open'));
      await page.goto('/#/');
      await page.reload();
      await page.locator('h1').first().waitFor();
      await page.getByRole('button', { name: 'Dismiss' }).first().waitFor();
      // The card can show before the saved data has loaded after the reload: wait for the demo task.
      await page.getByText('Send the invoice to Meera').first().waitFor({ state: 'attached' });
      await page.evaluate(() => document.fonts.ready);
      await expect(page).toHaveScreenshot(`${theme}-moment-greeting.png`);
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

// First-run onboarding (Phase 7): a fresh device, all three steps, in every theme. The screen
// must be solid (in First Light, Skyline and Frontier `--bg` alone is see-through).
for (const theme of ['vice', 'firstlight', 'skyline', 'frontier'] as const) {
  test(`${theme} onboarding`, async ({ page }) => {
    await page.clock.setFixedTime(NOW);
    await page.addInitScript((t) => localStorage.setItem('lt-theme', JSON.stringify({ state: { theme: t }, version: 0 })), theme);
    await page.goto('/');
    await page.getByRole('dialog', { name: 'Pick your look' }).waitFor();
    await page.evaluate(() => document.fonts.ready);
    await expect(page).toHaveScreenshot(`${theme}-onboarding-1.png`);
    await page.getByRole('button', { name: 'Next' }).click();
    await page.getByRole('button', { name: 'Next' }).waitFor();
    await expect(page).toHaveScreenshot(`${theme}-onboarding-2.png`);
    await page.getByRole('button', { name: 'Next' }).click();
    await page.getByRole('button', { name: 'Start' }).waitFor();
    await expect(page).toHaveScreenshot(`${theme}-onboarding-3.png`);
  });
}
