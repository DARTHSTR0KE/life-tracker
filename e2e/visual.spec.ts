import { expect, test, type Page } from '@playwright/test';

// The day in the pictures in design/final, so the date, streak and times never change between runs.
const NOW = new Date('2026-12-22T10:41:56+05:30');
const THEMES = ['vice', 'skyline', 'firstlight'] as const;
type Lt = { __lt: { seedDemo: (o?: { timer?: boolean }) => Promise<void>; seedPlans: (day: 'eve' | 'day') => Promise<unknown>; seedCalendar: () => Promise<void>; db: { tasks: { toArray: () => Promise<{ id: string; title: string }[]> } } } };

const PHONE = [
  ['today', '#/'], ['tasks', '#/tasks'], ['shelf', '#/shelf'], ['us', '#/us'], ['me', '#/me'],
  ['new-task', '#/tasks/new'], ['treats', '#/me/treats'], ['badges', '#/me/badges'], ['settings', '#/me/settings'], ['settings-look', '#/me/settings/look'], ['settings-day', '#/me/settings/day'], ['settings-reminders', '#/me/settings/reminders'], ['secrets', '#/me/secrets'], ['evening', '#/evening'], ['settings-fresh', '#/me/settings/fresh'],
] as const;
// With plans and the phone's calendar. [name, link, which day the trip is on, what to tap]
const PLANS = [
  ['plans', '#/us/plans', 'eve', null], ['plan-add', '#/us/plans', 'eve', 'Add a plan'], ['plan-eve', '#/', 'eve', null], ['plan-day', '#/', 'day', null], ['settings-calendar', '#/me/settings/calendar', 'eve', null],
] as const;
const LAPTOP = [['today', '#/'], ['tasks', '#/tasks'], ['shelf', '#/shelf'], ['us', '#/us'], ['me', '#/me'], ['settings', '#/me/settings/day']] as const;

async function start(page: Page, theme: string, demo: { timer?: boolean } | null) {
  await page.addInitScript((t) => {
    localStorage.setItem('lt-theme', JSON.stringify({ state: { theme: t }, version: 0 }));
    localStorage.setItem('lt-last-open-day', '2026-12-22');
  }, theme);
  if (!demo) return void (await page.goto('/'));
  await page.goto('/');
  await page.waitForFunction(() => !!(window as unknown as Partial<Lt>).__lt?.seedDemo);
  await page.evaluate((o) => (window as unknown as Lt).__lt.seedDemo(o), demo);
  // Seeding celebrates and unlocks things: a fresh load shows the day as you would open it.
  await page.goto('/?seeded');
  await page.waitForFunction(() => !!(window as unknown as Partial<Lt>).__lt?.db);
}
async function shoot(page: Page, name: string) {
  await page.evaluate(() => document.fonts.ready);
  // The last numbers come from the database a moment after the page: wait until nothing changes any more.
  let [text, same] = ['', 0];
  for (let i = 0; i < 50 && same < 5; i++) {
    const now = await page.locator('body').innerText();
    [text, same] = [now, now === text ? same + 1 : 0];
    await page.waitForTimeout(100);
  }
  await expect(page).toHaveScreenshot(`${name}.png`);
}

for (const theme of THEMES) {
  test.describe(theme, () => {
    test.beforeEach(({ page }) => page.clock.setFixedTime(NOW));

    for (const [name, hash] of PHONE)
      test(name, async ({ page }) => {
        await start(page, theme, {});
        await page.goto(`/${hash}`);
        await page.locator('h1').first().waitFor();
        await shoot(page, `${theme}-${name}`);
      });

    for (const [name, hash, day, tap] of PLANS)
      test(name, async ({ page }) => {
        await start(page, theme, {});
        await page.evaluate(async (d) => {
          const lt = (window as unknown as Lt).__lt;
          await lt.seedPlans(d);
          await lt.seedCalendar();
        }, day);
        await page.goto(`/?plans${hash}`);
        await page.locator('h1').first().waitFor();
        if (tap) await page.getByRole('button', { name: tap }).first().click();
        await shoot(page, `${theme}-${name}`);
      });

    test('focus', async ({ page }) => {
      await start(page, theme, { timer: true });
      const id = await page.evaluate(async () => (await (window as unknown as Lt).__lt.db.tasks.toArray()).find((t) => t.title === 'Edit the event reel')!.id);
      await page.goto(`/#/focus/${id}`);
      await page.getByRole('timer').waitFor();
      await shoot(page, `${theme}-focus`);
    });

    test('goodnight', async ({ page }) => {
      await page.clock.setFixedTime(new Date('2026-12-22T23:14:00+05:30'));
      await start(page, theme, {});
      await page.goto('/#/goodnight');
      await page.getByRole('button', { name: 'Goodnight' }).waitFor();
      await shoot(page, `${theme}-goodnight`);
    });

    for (const [name, hash] of LAPTOP)
      test(`laptop ${name}`, async ({ page }) => {
        await page.setViewportSize({ width: 1440, height: 900 });
        await start(page, theme, { timer: name === 'today' });
        await page.goto(`/${hash}`);
        await page.locator('h1').first().waitFor();
        await shoot(page, `${theme}-laptop-${name}`);
      });

    // The Windows app's floating panel fills its window, so use the window's size.
    test('panel', async ({ page }) => {
      await page.setViewportSize({ width: 360, height: 640 });
      await start(page, theme, { timer: true });
      await page.goto('/panel.html');
      const panel = page.getByRole('main', { name: 'Floating panel' });
      await panel.getByText('Edit the event reel').first().waitFor();
      await page.evaluate(() => document.fonts.ready);
      await expect(panel).toHaveScreenshot(`${theme}-panel.png`);
      await page.getByRole('button', { name: 'Shrink to a pill' }).click();
      const expand = page.getByRole('button', { name: 'Expand panel' });
      await expand.waitFor();
      await expect(expand.locator('..')).toHaveScreenshot(`${theme}-panel-pill.png`);
    });

    // A fresh device: all three steps.
    test('onboarding', async ({ page }) => {
      await start(page, theme, null);
      await page.getByRole('dialog', { name: 'Pick your look' }).waitFor();
      await shoot(page, `${theme}-onboarding-1`);
      await page.getByRole('button', { name: 'Next' }).click();
      await page.getByRole('button', { name: 'Next' }).waitFor();
      await shoot(page, `${theme}-onboarding-2`);
      await page.getByRole('button', { name: 'Next' }).click();
      await page.getByRole('button', { name: 'Start' }).waitFor();
      await shoot(page, `${theme}-onboarding-3`);
    });
  });
}
