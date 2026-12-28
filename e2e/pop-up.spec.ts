import { expect, test, type Page } from '@playwright/test';

// The pop-up (docs/FEATURE-ROUND-4.md § 7) in every size and with every card: nothing is cut off, every
// button can be hit, and it opens away from the edge it is at. In all three worlds, by night, and with
// "Bigger words".
const VIEWS = ['tiny', 'small', 'open', 'menu', 'call', 'pick', 'stuck', 'way', 'came', 'other', 'last', 'enough', 'steps', 'round', 'add'] as const;
type Lt = { __lt: { db: Record<string, { clear(): Promise<void>; toArray(): Promise<{ id: string }[]>; update(id: string, p: object): Promise<number> }>; seedDemo(o: object): Promise<void>; seedCalendar(): Promise<void>; addTask(t: object): Promise<{ id: string }>; startFocus?(id: string, min: number): Promise<string> } };

async function open(page: Page, theme: string, night: boolean): Promise<void> {
  await page.clock.install({ time: new Date('2026-12-28T11:35:00+05:30') });
  await page.addInitScript(([t, n]) => localStorage.setItem('lt-theme', JSON.stringify({ state: { theme: t, ...(n ? { light: 'night' } : {}) }, version: 0 })), [theme, night] as const);
  await page.goto('/');
  await page.waitForFunction(() => !!(window as unknown as Partial<Lt>).__lt?.addTask);
  await page.evaluate(async (night) => {
    const { db, seedDemo, seedCalendar, addTask } = (window as unknown as Lt).__lt;
    await seedDemo({ timer: true });
    await seedCalendar();
    const [f] = (await db.focus_sessions.toArray()) as unknown as { id: string; task_id: string; actual_min: number | null }[];
    for (const t of ['tasks', 'task_steps', 'plans', 'special_days']) await db[t].clear();
    const add = (title: string, estimate_min: number, plan_time: string | null = null, steps: object[] = []) => addTask({ title, estimate_min, plan_time, plan_day: '2026-12-28', list: 'work', quadrant: 3, due_date: null, steps });
    const now = await add('Annual report for the housing society, second draft with the new numbers', 60, null, [{ title: 'Read it once' }, { title: 'Check the numbers on page 12, third table from the top' }]);
    const back = await add('Site copy', 45);
    await add('Reply to the printer about the paper for the winter catalogue', 30, '13:00');
    await add('Call the bank', 15, '15:00');
    await add('Send the invoice', 10);
    const at = new Date(Date.now() - 20 * 60_000).toISOString();
    for (const x of (await db.focus_sessions.toArray()).slice(1)) await db.focus_sessions.update(x.id, { deleted_at: at });
    await db.focus_sessions.update(f.id, { task_id: now.id, started_at: at, planned_min: 45, actual_min: null });
    const [me] = (await db.profiles.toArray()) as unknown as { id: string; settings: object }[];
    await db.profiles.update(me.id, { settings: { ...me.settings, ...(night ? { light: 'night' } : {}), focusPaused: { taskId: back.id, leftMin: 25, line: 'the numbers on page 12, third table from the top', at } } });
  }, night);
  await page.goto('/panel.html?seeded#/panel');
  await page.locator('[data-stage] section').first().waitFor();
  await page.addStyleTag({ content: "html[data-window='panel'], html[data-window='panel'] body { background: #df9b6d !important; }" });
}
async function view(page: Page, v: (typeof VIEWS)[number]): Promise<void> {
  if (v === 'add') {
    await page.goto('/panel.html?add#/panel?add');
    return page.getByLabel('What needs doing?').first().waitFor();
  }
  await page.evaluate(async (v) => {
    const set = (key: string, value: object) => {
      const newValue = JSON.stringify(value);
      localStorage.setItem(key, newValue);
      dispatchEvent(new StorageEvent('storage', { key, newValue }));
    };
    const [f] = ((await (window as unknown as Lt).__lt.db.focus_sessions.toArray()) as unknown as { id: string; task_id: string; actual_min: number | null; deleted_at: string | null }[]).filter((x) => x.actual_min === null && !x.deleted_at);
    set('lt-popup', { size: v === 'tiny' || v === 'open' ? v : 'small', fade: false });
    set('lt-talk', ['tiny', 'small', 'open', 'menu', 'round'].includes(v) ? { kept: 1 } : { view: v, id: f.task_id, way: 'big', at: 'panel', since: Date.now(), kept: 1 });
    if (v === 'round') await (window as unknown as Lt).__lt.db.focus_sessions.update(f.id, { planned_min: 15 });
  }, v);
  if (v === 'menu') await page.getByRole('button', { name: 'Size and hiding' }).click();
  // The ring glows for five seconds, then it asks.
  if (v === 'round') {
    await page.locator('[data-glow]').waitFor();
    await page.clock.fastForward(6_000);
  }
  if (!['tiny', 'small', 'open', 'menu'].includes(v)) await page.locator(`[data-ask=${v}]`).first().waitFor();
}

const wrongOf = (page: Page, v: string) =>
  page.evaluate((v) => {
    const out: string[] = [];
    const stage = document.querySelector<HTMLElement>('[data-stage]')!;
    const box = stage.getBoundingClientRect();
    const say = (el: Element, what: string) => out.push(`${v}: "${(el.getAttribute('aria-label') ?? el.textContent ?? el.tagName).slice(0, 40)}" ${what}`);
    if (Math.abs(box.width - (v === 'tiny' ? 92 : 376)) > 1) out.push(`${v}: ${box.width} px wide`);
    if (box.height > innerHeight) out.push(`${v}: ${box.height} px high`);
    for (const el of stage.querySelectorAll<HTMLElement>('section, button, input, h2, p, b, small, span')) {
      const r = el.getBoundingClientRect();
      if (r.width && (r.left < box.left - 1 || r.right > box.right + 1 || r.top < box.top - 1 || r.bottom > box.bottom + 1)) say(el, 'sticks out');
    }
    for (const b of stage.querySelectorAll<HTMLElement>('button')) {
      const r = b.getBoundingClientRect();
      if (r.width < 43.9 || r.height < 43.9) say(b, `is ${r.width.toFixed(0)} × ${r.height.toFixed(0)}`);
      if (!b.querySelector('img, svg') && b.scrollWidth > b.clientWidth + 1) say(b, 'is cut off');
    }
    return out;
  }, v);

for (const theme of ['vice', 'skyline', 'firstlight'])
  for (const how of ['day', 'night', 'bigger words'])
    test(`pop-up: every card fits, ${theme}, ${how}`, async ({ browser, baseURL }) => {
      test.setTimeout(90_000);
      // "Bigger words" zooms the window (platform/desktop.ts BIGGER), which is the same as a finer screen.
      const context = await browser.newContext({ baseURL, viewport: { width: 376, height: 780 }, deviceScaleFactor: how === 'bigger words' ? 1.15 : 1, reducedMotion: 'reduce', timezoneId: 'Asia/Kolkata', locale: 'en-IN' });
      const page = await context.newPage();
      await open(page, theme, how === 'night');
      const wrong: string[] = [];
      for (const v of VIEWS) {
        await view(page, v);
        await page.waitForTimeout(120);
        wrong.push(...(await wrongOf(page, v)));
        if (process.env.SHOW) await page.locator('[data-stage]').screenshot({ path: `test-results/pop-up-${v}-${theme}-${how.replace(' ', '-')}.png` });
      }
      expect(wrong).toEqual([]);
      await context.close();
    });

test('pop-up: it opens away from its edge, and the strip stays where it is', async ({ page }) => {
  await page.setViewportSize({ width: 376, height: 780 });
  await open(page, 'vice', false);
  await view(page, 'call');
  const [strip, card] = [page.getByRole('region', { name: 'Now' }), page.locator('[data-ask]')];
  const tops = async () => [(await strip.boundingBox())!.y, (await card.boundingBox())!.y];
  let [a, b] = await tops();
  expect(a).toBeLessThan(b);
  // At the bottom of the screen the card is above it, and the strip at the very bottom.
  await page.locator('[data-stage]').evaluate((el) => el.setAttribute('data-up', 'true'));
  [a, b] = await tops();
  expect(a).toBeGreaterThan(b);
  const box = (await strip.boundingBox())!;
  expect(Math.round(box.y + box.height)).toBe(780 - 8);
});
