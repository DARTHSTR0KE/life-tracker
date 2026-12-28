import { expect, test, type Page } from '@playwright/test';

// Every little secret can really be found: the right moment, a real tap where it stands, and it is
// written down (docs/SPEC.md "The little secrets").
type Setup = (page: Page) => Promise<void>;
interface Case {
  theme: 'vice' | 'skyline' | 'firstlight';
  code: string;
  /** The clock in India. */
  at: string;
  setup?: Setup;
  hash?: string;
  /** Held or found some other way than a tap in the scene. */
  find?: Setup;
}

const repo = (page: Page, body: string) =>
  page.evaluate(`(async () => {
    const [tasks, habits, days, { db }, day] = await Promise.all(['data/tasksRepo', 'data/habitsRepo', 'data/specialDaysRepo', 'data/db', 'rules/day'].map((p) => import('/src/' + p + '.ts')));
    ${body}
  })()`);
const finish = (title: string): Setup => async (page) => void (await repo(page, `const t = (await db.tasks.toArray()).find((x) => x.title === ${JSON.stringify(title)}); await db.tasks.update(t.id, { due_date: '2026-12-22' }); await tasks.completeTask(t.id);`));
const hold: Setup = async (page) => {
  const mark = page.locator('img[src*="ui/car"], [class*=scale][role=progressbar]').first();
  await mark.waitFor();
  await page.waitForTimeout(700); // the day settles
  await page.locator('[class*=wait]').waitFor({ state: 'detached' });
  const box = (await mark.boundingBox())!;
  await page.mouse.move(box.x + box.width / 2, box.y + box.height / 2);
  await page.mouse.down();
  await page.waitForTimeout(800);
  await page.mouse.up();
};

// 27 December is a Sunday.
const CASES: Case[] = [
  { theme: 'vice', code: 'painted_egg', at: '2026-12-27T18:00' },
  { theme: 'vice', code: 'two_am_visitor', at: '2026-12-22T02:30' },
  { theme: 'vice', code: 'jet_ski_dog', at: '2026-12-27T17:30', setup: async (page) => void (await repo(page, `for (const t of await db.tasks.toArray()) if (t.status === 'open' && (t.quadrant === 1 || t.quadrant === 3)) await tasks.completeTask(t.id);`)) },
  { theme: 'vice', code: 'secret_station', at: '2026-12-22T15:40', find: hold },
  { theme: 'vice', code: 'alligator_hat', at: '2026-12-22T10:00' },
  { theme: 'skyline', code: 'thread_spider', at: '2026-12-22T10:00', find: async (page) => { await page.waitForSelector('[data-secret=thread_spider]', { state: 'attached', timeout: 16_000 }); await tap(page, 'thread_spider'); } },
  { theme: 'skyline', code: 'upside_down', at: '2026-12-22T10:00', setup: finish('Reply to Meher') },
  { theme: 'skyline', code: 'photo_of_the_day', at: '2026-12-22T10:00', setup: async (page) => void (await repo(page, `await habits.updateToday({ steps: 12000, plank_done: true, pages_read: 12 }); const t = (await db.tasks.toArray()).find((x) => x.title === 'Edit the event reel'); await tasks.startFocus(t.id, 45);`)) },
  { theme: 'skyline', code: 'ledge_pizza', at: '2026-12-27T12:15' },
  { theme: 'skyline', code: 'two_of_them', at: '2026-12-22T10:00', setup: async (page) => void (await repo(page, `await days.addSpecialDay({ kind: 'date_day', title: 'Date day', date: '2026-12-22' });`)) },
  { theme: 'firstlight', code: 'briefcase', at: 'BRIEFCASE' },
  { theme: 'firstlight', code: 'scan_mode', at: '2026-12-22T15:40', find: hold },
  {
    theme: 'firstlight', code: 'laser_hallway', at: '2026-12-22T10:00', hash: '#/shelf/add',
    find: async (page) => {
      await page.route('**/openlibrary.org/**', async (r) => { await new Promise((ok) => setTimeout(ok, 4000)); await r.fulfill({ json: { docs: [] } }).catch(() => undefined); });
      await page.getByLabel('A game, a book or a comic').fill('salt');
      await page.getByRole('button', { name: 'Ro goes under the lasers' }).click();
    },
  },
  { theme: 'vice', code: 'find-12', at: '2026-12-22T10:00' },
  { theme: 'skyline', code: 'find-01', at: '2027-01-05T10:00' },
  { theme: 'firstlight', code: 'dressed_up', at: '2026-12-27T20:30' },
  { theme: 'firstlight', code: 'getaway_car', at: '2026-12-22T10:00', setup: async (page) => void (await repo(page, `for (const t of (await db.tasks.toArray()).filter((x) => x.status === 'done')) await db.tasks.update(t.id, t.quadrant === 1 ? {} : { completed_at: '2026-12-21T05:00:00.000Z' });`)) },
];

/** A real tap on it, where no card lies over it. */
async function tap(page: Page, code: string) {
  await page.waitForSelector(`[data-secret=${code}]`, { state: 'attached' });
  const spot = () =>
    page.evaluate((c) => {
      const r = document.querySelector(`[data-secret=${c}]`)!.getBoundingClientRect();
      const open = (x: number, y: number) => x > 0 && y > 0 && x < innerWidth && y < innerHeight && !document.elementFromPoint(x, y)?.closest('a, button:not([data-ro]), section, header, [class*=wait]');
      for (const [fx, fy] of [[0.5, 0.5], [0.5, 0.2], [0.2, 0.5], [0.8, 0.5], [0.5, 0.8]]) {
        const [x, y] = [r.left + r.width * fx, r.top + r.height * fy];
        if (open(x, y)) return `${Math.round(x)},${Math.round(y)}`;
      }
      return null;
    }, code);
  await expect.poll(spot, { message: `${code} can be tapped on the screen` }).not.toBeNull();
  const [x, y] = (await spot())!.split(',').map(Number);
  await page.mouse.click(x, y);
}

for (const [wide, c] of [false, true].flatMap((w) => CASES.map((x) => [w, x] as const)))
  test(`${c.theme}: ${c.code}${wide ? ' on the laptop' : ''}`, async ({ page }) => {
    if (wide) await page.setViewportSize({ width: 1536, height: 816 });
    let at = c.at;
    if (at === 'BRIEFCASE') {
      await page.goto('/panel.html');
      at = `${await page.evaluate(`import('/src/rules/secrets.ts').then((m) => m.briefcaseDay('2026-12-21'))`)}T10:00`;
    }
    await page.clock.setFixedTime(new Date(`${at}:20+05:30`));
    await page.addInitScript((t) => localStorage.setItem('lt-theme', JSON.stringify({ state: { theme: t }, version: 0 })), c.theme);
    await page.goto('/');
    await page.waitForFunction(() => !!(window as unknown as { __lt?: { seedDemo: unknown } }).__lt?.seedDemo);
    await page.evaluate(() => (window as unknown as { __lt: { seedDemo: () => Promise<void> } }).__lt.seedDemo());
    await repo(page, 'await db.secrets.clear();');
    await c.setup?.(page);
    await page.goto(`/${c.hash ?? '#/'}`);
    await page.reload();
    await page.locator('h1').first().waitFor();
    if (c.find) await c.find(page);
    else await tap(page, c.code);
    await expect.poll(() => repo(page, `return (await db.secrets.toArray()).map((s) => s.code);`)).toEqual([c.code]);
    // He stands behind most of them: a secret under the finger wins, and he isn't called.
    expect(await page.evaluate(() => JSON.parse(localStorage.getItem('lt-talk') ?? '{}').view ?? null)).toBeNull();
  });
