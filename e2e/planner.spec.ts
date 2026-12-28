import { expect, test, type Browser, type Page } from '@playwright/test';

// Dragging in a real browser (docs/FEATURE-ROUND-4.md § 1, § 9): the mouse on the laptop, a finger on the
// phone; a scrolling finger never drags; a reload shows what he left.
const NOW = '2026-12-22T10:41:00+05:30';
type Row = { title: string; plan_day: string | null; plan_time: string | null; estimate_min: number | null };

async function open(browser: Browser, baseURL: string, phone: boolean): Promise<Page> {
  const page = await (await browser.newContext({ viewport: phone ? { width: 390, height: 844 } : { width: 1536, height: 816 }, hasTouch: phone, isMobile: phone, reducedMotion: 'reduce', timezoneId: 'Asia/Kolkata', locale: 'en-IN' })).newPage();
  await page.clock.setFixedTime(new Date(NOW));
  await page.goto(`${baseURL}/`);
  await page.waitForFunction(() => !!(window as never as { __lt?: unknown }).__lt);
  await page.evaluate(async () => {
    const lt = (window as never as { __lt: { db: Record<string, { clear(): Promise<void> }>; seedDemo(o: object): Promise<void>; addTask(t: object): Promise<unknown> } }).__lt;
    await lt.seedDemo({ timer: false });
    await lt.db.tasks.clear();
    const add = (title: string, estimate_min: number, plan_time: string | null = null) => lt.addTask({ title, estimate_min, plan_time, plan_day: '2026-12-22', list: 'work', quadrant: 3, due_date: null, steps: [] });
    await add('Fixed one', 60, '15:00');
    for (const n of ['One', 'Two', 'Three', 'Four', 'Five', 'Six', 'Seven', 'Eight', 'Nine']) await add(`Task ${n}`, 30);
  });
  // Seeded, and not asked for his first settings.
  await page.goto(`${baseURL}/?seeded#${phone ? '/day' : '/'}`);
  await page.locator('[data-day]').waitFor();
  // The opening lies over it until everything is read.
  await page.locator('[data-row]').first().click({ trial: true });
  return page;
}
const row = async (page: Page, title: string): Promise<Row> =>
  page.evaluate(async (x) => (await (window as never as { __lt: { db: { tasks: { toArray(): Promise<Row[]> } } } }).__lt.db.tasks.toArray()).find((t) => t.title === x)!, title);
/** Where a time stands in the day: from the lines of the hours. */
async function yOf(page: Page, hour: string, plus = 0): Promise<{ x: number; y: number }> {
  return page.evaluate(([h, m]) => {
    const lines = [...document.querySelectorAll<HTMLElement>('[data-day] [aria-hidden] > span')];
    const y = (i: number) => lines[i].parentElement!.getBoundingClientRect().top;
    const i = lines.findIndex((l) => l.textContent === h);
    const box = document.querySelector('[data-day]')!.getBoundingClientRect();
    return { x: box.left + box.width * 0.6, y: y(i) + ((y(i + 1) - y(i)) / 60) * Number(m) };
  }, [hour, plus] as const);
}
const middle = async (page: Page, sel: string) => {
  const b = (await page.locator(sel).first().boundingBox())!;
  return { x: b.x + b.width / 2, y: b.y + b.height / 2, top: b.y, left: b.x };
};
const rowOf = (title: string) => `[data-row]:has-text("${title}")`;
const blockOf = (title: string) => `[data-block]:has-text("${title}")`;

test('laptop: from the list into the day, along it, longer, and back; a reload shows the same', async ({ browser, baseURL }) => {
  const page = await open(browser, baseURL!, false);
  const errors: string[] = [];
  page.on('pageerror', (e) => errors.push(e.message));
  const from = await middle(page, rowOf('Task One'));
  const noon = await yOf(page, '12 pm');
  await page.mouse.move(from.x, from.top + 6);
  await page.mouse.down();
  await page.mouse.move(from.x + 30, from.y, { steps: 3 });
  await page.mouse.move(noon.x, noon.y + 15, { steps: 8 });
  // While he holds it, it says its times.
  await expect(page.locator(blockOf('Task One'))).toContainText('12:00 to 12:30 pm');
  await page.mouse.up();
  await expect.poll(async () => (await row(page, 'Task One')).plan_time).toBe('12:00');

  // The next one on top of it: what is there makes room, and is shown so before he lets go.
  const two = await middle(page, rowOf('Task Two'));
  await page.mouse.move(two.x, two.top + 6);
  await page.mouse.down();
  await page.mouse.move(two.x + 30, two.y, { steps: 3 });
  await page.mouse.move(noon.x, noon.y + 15, { steps: 8 });
  await expect(page.locator(blockOf('Task One'))).toContainText('12:30 to 1:00 pm');
  await page.mouse.up();
  await expect.poll(async () => [(await row(page, 'Task Two')).plan_time, (await row(page, 'Task One')).plan_time]).toEqual(['12:00', '12:30']);

  // One Undo for both; Escape puts back what he holds.
  await page.getByRole('button', { name: 'Undo', exact: true }).click();
  await expect.poll(async () => [(await row(page, 'Task Two')).plan_time, (await row(page, 'Task One')).plan_time]).toEqual([null, '12:00']);
  const b = await middle(page, blockOf('Task One'));
  await page.mouse.move(b.x, b.top + 6);
  await page.mouse.down();
  await page.mouse.move(b.x, b.y + 160, { steps: 6 });
  await page.keyboard.press('Escape');
  await page.mouse.up();
  await page.waitForTimeout(200);
  expect((await row(page, 'Task One')).plan_time).toBe('12:00');

  // The lower edge is its length.
  const box = (await page.locator(blockOf('Task One')).boundingBox())!;
  const hour = (await yOf(page, '1 pm')).y - noon.y;
  await page.mouse.move(box.x + box.width / 2, box.y + box.height - 3);
  await page.mouse.down();
  await page.mouse.move(box.x + box.width / 2, box.y + box.height - 3 + hour / 4, { steps: 5 });
  await page.mouse.up();
  await expect.poll(async () => (await row(page, 'Task One')).estimate_min).toBe(45);
  await page.reload();
  await expect(page.locator(blockOf('Task One'))).toContainText('12:00 to 12:45 pm');

  // Back on the list: its time is gone.
  const back = await middle(page, blockOf('Task One'));
  const list = await middle(page, '[data-rows]');
  await page.mouse.move(back.x, back.top + 8);
  await page.mouse.down();
  await page.mouse.move(back.x - 60, back.y, { steps: 3 });
  await page.mouse.move(list.x, list.y, { steps: 8 });
  await page.mouse.up();
  await expect.poll(async () => (await row(page, 'Task One')).plan_time).toBeNull();
  expect(errors).toEqual([]);
  await page.context().close();
});

test('phone: held for a moment a row comes along; a finger that scrolls never drags', async ({ browser, baseURL }) => {
  const page = await open(browser, baseURL!, true);
  const cdp = await page.context().newCDPSession(page);
  const touch = (type: 'touchStart' | 'touchMove' | 'touchEnd', x = 0, y = 0) => cdp.send('Input.dispatchTouchEvent', { type, touchPoints: type === 'touchEnd' ? [] : [{ x, y }] });
  const one = await middle(page, rowOf('Task One'));
  const top = () => page.evaluate(() => document.querySelector('[data-rows]')!.scrollTop);

  // A quick swipe over the list: it scrolls, and nothing has moved.
  await touch('touchStart', one.x - 40, one.y);
  for (let i = 1; i <= 10; i++) await touch('touchMove', one.x - 40, one.y - i * 14);
  await touch('touchEnd');
  await expect.poll(top).toBeGreaterThan(60);
  expect((await row(page, 'Task One')).plan_time).toBeNull();
  await page.evaluate(() => void (document.querySelector('[data-rows]')!.scrollTop = 0));
  await page.waitForTimeout(500);
  const before = await top();

  // Held, then up into the day.
  const noon = await yOf(page, '12 pm');
  const at = await middle(page, rowOf('Task One'));
  await touch('touchStart', at.x - 40, at.y);
  await page.waitForTimeout(350);
  for (let i = 1; i <= 8; i++) await touch('touchMove', at.x - 40 + (i * (noon.x - at.x + 40)) / 8, at.y + (i * (noon.y + 12 - at.y)) / 8);
  await expect(page.locator(blockOf('Task One'))).toContainText('12:00 to 12:30 pm');
  // The list under his finger stood still all the while.
  expect(await top()).toBe(before);
  await touch('touchEnd');
  await expect.poll(async () => (await row(page, 'Task One')).plan_time).toBe('12:00');

  // A block of the day goes at once, without holding it.
  const b = await middle(page, blockOf('Task One'));
  const hour = (await yOf(page, '1 pm')).y - noon.y;
  await touch('touchStart', b.x, b.y);
  for (let i = 1; i <= 8; i++) await touch('touchMove', b.x, b.y + (i * hour) / 8);
  await touch('touchEnd');
  await expect.poll(async () => (await row(page, 'Task One')).plan_time).toBe('13:00');
  await page.context().close();
});
