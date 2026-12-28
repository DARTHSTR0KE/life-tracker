import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { expect, test, type Locator, type Page } from '@playwright/test';

// Every screen in the three worlds, against how it looked when someone last looked at it
// (e2e/__screenshots__). The day is the one in design/new-look, so nothing changes between runs.
//
// SIDE=1 npm run test:visual   also puts each screen next to its approved page, in test-results/side.
const THEMES = ['vice', 'skyline', 'firstlight'] as const;
type Db = { tasks: { toArray: () => Promise<{ id: string; title: string }[]> }; plans: Db['tasks']; books: Db['tasks']; games: Db['tasks']; series: Db['tasks'] };
type Lt = { __lt: { seedDemo: (o?: { timer?: boolean }) => Promise<void>; seedPlans: (day: 'eve' | 'day') => Promise<unknown>; seedCalendar: () => Promise<void>; db: Db } };

interface Shot {
  name: string;
  /** "#/tasks/:Edit the event reel" is that task's page; the table is the word before it. */
  hash: string;
  /** The number of its approved page. */
  page?: number;
  /** The clock in India on Tuesday 22 December 2026. */
  at?: string;
  timer?: boolean;
  plans?: 'eve' | 'day';
  /** With its picture; else only the page over it. */
  picture?: boolean;
}

const PHONE: readonly Shot[] = [
  { name: 'today', hash: '#/', page: 24, timer: true, picture: true },
  { name: 'today-night', hash: '#/', at: '21:10', picture: true },
  { name: 'today-plan', hash: '#/', page: 50, plans: 'day', at: '10:41', picture: true },
  { name: 'morning', hash: '#/plan/look', page: 18 },
  { name: 'fits', hash: '#/fits', page: 32, at: '16:10' },
  { name: 'clock', hash: '#/focus/tasks:Edit the event reel', page: 25, timer: true },
  { name: 'evening', hash: '#/evening', at: '21:10' },
  { name: 'close', hash: '#/goodnight', page: 71, at: '23:14' },
  { name: 'tasks', hash: '#/tasks', page: 37 },
  { name: 'task', hash: '#/tasks/tasks:Edit the event reel', page: 39 },
  { name: 'add-task', hash: '#/tasks/new', page: 34 },
  { name: 'sort', hash: '#/tasks/sort', page: 38 },
  { name: 'quick-note', hash: '#/quick-note', page: 36 },
  { name: 'shelf', hash: '#/shelf', page: 40 },
  { name: 'book', hash: '#/shelf/book/books:The Long Tide', page: 41 },
  { name: 'game', hash: '#/shelf/game/games:Paper Moons', page: 42 },
  { name: 'comic', hash: '#/shelf/comic/series:The Last Ferryman' },
  { name: 'comics', hash: '#/shelf/all?kind=comics' },
  { name: 'add-shelf', hash: '#/shelf/add', page: 44 },
  { name: 'us', hash: '#/us', page: 45 },
  { name: 'coming-up', hash: '#/us/plans', page: 46, plans: 'eve' },
  { name: 'add-plan', hash: '#/us/plans/new', page: 47 },
  { name: 'trip', hash: '#/us/plan/plans:Ferry to Alibaug', page: 54, plans: 'eve' },
  { name: 'special-days', hash: '#/us/days', page: 55 },
  { name: 'things-about', hash: '#/us/notes', page: 56 },
  { name: 'me', hash: '#/me', page: 57 },
  { name: 'treats', hash: '#/me/treats', page: 58 },
  { name: 'badges', hash: '#/me/badges', page: 59 },
  { name: 'week', hash: '#/me/time', page: 60 },
  { name: 'secrets', hash: '#/me/secrets', page: 61 },
  { name: 'why', hash: '#/me/why', page: 152 },
  { name: 'year', hash: '#/me/year' },
  { name: 'settings', hash: '#/me/settings', page: 62 },
  { name: 'settings-look', hash: '#/me/settings/look', page: 63 },
  { name: 'settings-day', hash: '#/me/settings/day', page: 64 },
  { name: 'settings-habits', hash: '#/me/settings/habits', page: 65 },
  { name: 'settings-reminders', hash: '#/me/settings/reminders', page: 66 },
  { name: 'settings-calendar', hash: '#/me/settings/calendar', page: 67, plans: 'eve' },
  { name: 'settings-fresh', hash: '#/me/settings/fresh', page: 70 },
];
const LAPTOP: readonly Shot[] = [
  { name: 'today', hash: '#/', page: 76, timer: true, picture: true },
  { name: 'today-night', hash: '#/', page: 77, at: '21:10' },
  { name: 'tasks', hash: '#/tasks', page: 80 },
  { name: 'shelf', hash: '#/shelf', page: 82 },
  { name: 'us', hash: '#/us', page: 81 },
  { name: 'me', hash: '#/me' },
  { name: 'settings', hash: '#/me/settings/day', page: 83 },
];

/** Something of the page itself is there (a card without a title starts with its field). */
const SHOWN = 'h1, h2, main input, [role=dialog]';

/** Seeds the day, and opens the app as he would find it. */
async function open(page: Page, theme: string, s: Pick<Shot, 'at' | 'timer' | 'plans'>, file = '/') {
  await page.clock.setFixedTime(new Date(`2026-12-22T${s.at ?? '10:41'}:56+05:30`));
  await page.addInitScript((t) => localStorage.setItem('lt-theme', JSON.stringify({ state: { theme: t }, version: 0 })), theme);
  await page.goto('/');
  await page.waitForFunction(() => !!(window as unknown as Partial<Lt>).__lt?.seedDemo);
  await page.evaluate(async ({ timer, plans }) => {
    const lt = (window as unknown as Lt).__lt;
    await lt.seedDemo({ timer });
    if (plans) {
      await lt.seedPlans(plans);
      await lt.seedCalendar();
    }
  }, { timer: !!s.timer, plans: s.plans ?? null });
  // Seeding celebrates and unlocks things: a fresh load shows the day as you would open it.
  await page.goto(`${file}?seeded${file === '/' ? '#/me/settings/about' : '#/panel'}`);
  await page.waitForFunction(() => !!(window as unknown as Partial<Lt>).__lt?.db);
  // Until it knows that there is data, the app covers itself (src/app/Onboarding.tsx).
  if (file === '/') await page.waitForFunction(() => localStorage.getItem('lt-onboarded') === '1');
}
/** Goes to a page of the app that is open. */
async function go(page: Page, hash: string) {
  const to = await page.evaluate(async (h) => {
    const [, before, table, title] = /^(.*\/)(tasks|plans|books|games|series):(.+)$/.exec(h) ?? [];
    return title ? before + (await (window as unknown as Lt).__lt.db[table as keyof Db].toArray()).find((r) => r.title === title)!.id : h;
  }, hash);
  await page.evaluate((h) => void (location.hash = h), to);
  await page.waitForTimeout(150);
  await page.locator(SHOWN).first().waitFor();
}
/** The same day and hour is seeded once for all its pages. */
function groups(shots: readonly Shot[]): Shot[][] {
  const by = new Map<string, Shot[]>();
  for (const s of shots) {
    const key = [s.at, s.timer, s.plans].join();
    by.set(key, [...(by.get(key) ?? []), s]);
  }
  // Two tests can run next to each other: not more than a dozen pages in one.
  return [...by.values()].flatMap((g) => Array.from({ length: Math.ceil(g.length / 12) }, (_, i) => g.slice(i * 12, i * 12 + 12)));
}
/** The last numbers come from the database a moment after the page: until nothing changes any more. */
async function settled(page: Page) {
  await page.evaluate(() => document.fonts.ready);
  let [text, same] = ['', 0];
  for (let i = 0; i < 50 && same < 5; i++) {
    const now = await page.locator('body').innerText();
    [text, same] = [now, now && now === text ? same + 1 : 0];
    await page.waitForTimeout(100);
  }
  await page.waitForFunction(() => [...document.images].every((i) => i.complete));
}
async function shoot(page: Page, name: string, s: Pick<Shot, 'picture' | 'page'> = {}, only?: Locator) {
  await settled(page);
  if (process.env.SIDE) return void (await beside(page, name, s.page));
  await expect.soft((only ?? page) as Page).toHaveScreenshot(`${name}.webp`, s.picture ? {} : { stylePath: 'e2e/no-pictures.css' });
}
/** The app on the left, the approved page on the right. */
async function beside(page: Page, name: string, n?: number) {
  const app = (await page.screenshot({ type: 'jpeg', quality: 90 })).toString('base64');
  const drawn = n && readFileSync(`design/new-look/pages/${String(n).padStart(3, '0')}.webp`).toString('base64');
  const { width, height } = page.viewportSize()!;
  const sheet = await page.context().newPage();
  await sheet.setViewportSize({ width: Math.round(width * 3.4), height: height + 20 });
  await sheet.setContent(`<body style="margin:10px;display:flex;gap:20px;background:#888"><img height="${height}" src="data:image/jpeg;base64,${app}">${drawn ? `<img style="max-height:${height}px;max-width:${Math.round(width * 2.3)}px" src="data:image/webp;base64,${drawn}">` : ''}`);
  mkdirSync('test-results/side', { recursive: true });
  writeFileSync(`test-results/side/${name}.jpg`, await sheet.screenshot({ type: 'jpeg', quality: 85 }));
  await sheet.close();
}

for (const theme of THEMES) {
  test.describe(theme, () => {
    for (const [where, shots, size] of [['', PHONE, { width: 390, height: 844 }], ['laptop-', LAPTOP, { width: 1440, height: 900 }]] as const)
      for (const group of groups(shots))
        test(`${where}${group.map((s) => s.name).join(' ')}`, async ({ page }) => {
          test.setTimeout(30_000 + group.length * 10_000);
          await page.setViewportSize(size);
          await open(page, theme, group[0]);
          for (const s of group) {
            await go(page, s.hash);
            await shoot(page, `${theme}-${where}${s.name}`, s);
          }
        });

    // The pop-up on Windows is as big as what it shows.
    test('pop-up', async ({ page }) => {
      await page.setViewportSize({ width: 390, height: 700 });
      await open(page, theme, { timer: true }, '/panel.html');
      await page.addStyleTag({ content: "html[data-window='panel'], html[data-window='panel'] body { background: #fbf7ef !important; }" });
      await page.getByRole('main', { name: 'Pop-up' }).waitFor();
      const box = page.locator('[data-stage]');
      await page.getByRole('button', { name: /Open the pop-up/ }).waitFor();
      await shoot(page, `${theme}-popup-small`, { picture: true }, box);
      await page.getByRole('button', { name: /Open the pop-up/ }).click();
      await page.getByRole('button', { name: 'Make it small' }).waitFor();
      await shoot(page, `${theme}-popup`, { picture: true }, box);
    });

    // A new device: every step of the first day.
    test('first day', async ({ page }) => {
      await page.clock.setFixedTime(new Date('2026-12-22T10:41:56+05:30'));
      await page.addInitScript((t) => localStorage.setItem('lt-theme', JSON.stringify({ state: { theme: t }, version: 0 })), theme);
      await page.goto('/');
      await page.getByRole('heading', { name: 'Keep it safe' }).waitFor();
      await shoot(page, `${theme}-first-day`);
    });

    // The yearly wrap with made-up numbers, one picture of each kind.
    test('wrap', async ({ page }) => {
      test.setTimeout(60_000);
      await open(page, theme, {});
      await page.evaluate(() => void (location.hash = '#/year/example'));
      const card = page.locator('[data-is]').last();
      const next = async (to: string) => {
        for (let i = 0; i < 20 && (await card.getAttribute('data-is')) !== to; i++) {
          await page.keyboard.press('ArrowRight');
          await page.waitForTimeout(350);
        }
        await expect(card).toHaveAttribute('data-is', to);
      };
      for (const to of ['work', 'rocks', 'books', 'keep']) {
        await next(to);
        await page.waitForTimeout(1500);
        await shoot(page, `${theme}-wrap-${to}`, { picture: true });
      }
    });
  });
}
