// "Only my own things" (docs/FEATURE-ROUND-3.md § 9): every page, the pop-up, the widgets and the watch,
// with days and plans for two saved, and not one word, picture or heart about the two of them.
import { act, cleanup, fireEvent, render, renderHook, screen, waitFor } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { afterEach, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest';
import { readFileSync } from 'node:fs';
import { exampleYear } from '../content/yearExample';
import { ICONS } from '../components/icons.gen';
import { ensureSeeded, getSettings, updateSettings } from '../data/base';
import { db } from '../data/db';
import { seedDemo, seedPlans } from '../data/demo';
import { hideFor, HiddenAs, isHidden, useOnlyMine, watchOnlyMine } from '../data/onlyMine';
import { addPartnerNote } from '../data/partnerRepo';
import { addPlan, addToBag } from '../data/plansRepo';
import { addSpecialDay, startLive } from '../data/specialDaysRepo';
import { useSync } from '../data/sync/syncStore';
import { addNote, addTask } from '../data/tasksRepo';
import { soloOf } from '../rules/onlyMine';
import { PICTURES as EVERY } from '../rules/scene';
import { pictureNumber } from '../rules/watchPictures';
import type { WidgetSnapshot } from '../rules/widgets';
import { useThemeStore } from '../theme/themeStore';
import { THEMES } from '../theme/vocabulary';
import { AppRoutes } from './App';
import { BackdropLayer } from '../scenes/BackdropLayer';
import { FIND, MENU, BEHIND } from './settings/pages';
import { switchOnlyMine } from './onlyMine';
import { useSnapshot } from './useSnapshot';
import { useWidgets } from './useWidgets';

const saved = vi.hoisted(() => ({ last: null as unknown }));
vi.mock('../platform/widgets', async (real) => ({ ...(await real<object>()), saveWidgetSnapshot: async (s: unknown) => void (saved.last = s) }));

// Made up, and nowhere else in the app.
const HER = 'Zerlina';
const DAY = '2026-12-22';
const at = (hm: string, day = DAY) => vi.setSystemTime(new Date(`${day}T${hm}:00+05:30`));

const HEART = ICONS.us.flatMap((d) => d.split('|')).map((d) => d.replace(/^~/, ''));
const WORDS: [string, RegExp][] = [
  ['Ar', /(?<![\p{L}\p{N}])Ar(?![\p{L}\p{N}])/u], ['her name', new RegExp(HER, 'i')], ['together', /together/i], ['two of you', /two of (you|us|them)|both of (you|us)|just the two/i],
  ['date day', /date[ -_]?(day|night)/i], ['movie night', /movie[ -_]?night/i], ['anniversary', /anniversar/i], ['partner', /partner|girlfriend|wife/i], ['made it official', /made it official/i],
];
/** The pictures with the two of them in it. */
const PICTURES = /\/(date|movie|apart|dinner|wedding_2|cinema_2|show_2|comic_2|flight_2|train_2|bus_2|car_2|ferry_2|bike_2)\.(webp|mp4|webm)/;
const found = (text: string) => WORDS.filter(([, w]) => w.test(text)).map(([w]) => `${w}: …${text.slice(Math.max(0, text.search(WORDS.find(([x]) => x === w)![1]) - 40)).slice(0, 90)}`);

/** Everything someone can see or hear on the page: words, labels, pictures, the heart. */
function seen(): string[] {
  const all = [...document.body.querySelectorAll('*')];
  const words = [document.body.textContent ?? '', ...all.flatMap((e) => ['aria-label', 'title', 'placeholder', 'alt', 'value'].map((a) => e.getAttribute(a) ?? ''))].join(' \n ');
  const pictures = all.flatMap((e) => ['src', 'poster', 'style'].map((a) => e.getAttribute(a) ?? '')).filter((s) => PICTURES.test(s));
  const hearts = all.filter((e) => e.tagName.toLowerCase() === 'path' && HEART.includes(e.getAttribute('d') ?? ''));
  return [...found(words), ...pictures.map((p) => `picture ${p.match(PICTURES)![1]}`), ...(hearts.length ? [`a heart in “${hearts[0].closest('a,button,li,section,div')?.textContent?.slice(0, 60)}”`] : [])];
}
/** Says all of them at once, so one run is enough to mend them. */
const none = (wrong: readonly string[]) => {
  if (wrong.length) throw new Error(`About the two of them:\n${wrong.join('\n')}`);
};
/** Until nothing changes any more, also on a busy computer. */
const settle = async () => {
  let before = '';
  for (let i = 0, same = 0; i < 40 && same < 4; i++) {
    await act(async () => new Promise((r) => setTimeout(r, 12)));
    const now = `${document.body.querySelectorAll('*').length} ${document.body.textContent}`;
    same = now === before ? same + 1 : 0;
    before = now;
  }
};
async function open(path: string): Promise<string[]> {
  render(
    <MemoryRouter initialEntries={[path]}>
      <BackdropLayer />
      <AppRoutes />
    </MemoryRouter>,
  );
  await waitFor(() => expect(document.body.textContent!.length + document.body.querySelectorAll('button,a').length).toBeGreaterThan(3)).catch(() => undefined);
  await settle();
  const out = seen();
  return out;
}

/** The pages as App.tsx has them, so that a new one can't be forgotten here. */
const ROUTES = [...readFileSync('src/app/App.tsx', 'utf8').matchAll(/<Route path="([^"*]+)"/g)].map((m) => m[1]);
const ids: Record<string, string[]> = {};
async function pages(): Promise<string[]> {
  // What is about her first.
  const about = (r: { title?: string }) => (/anniversary|Zerlina|date day|movie/i.test(r.title ?? '') ? 0 : 1);
  const of = async (t: 'tasks' | 'books' | 'games' | 'series' | 'plans' | 'special_days') => (await db.table(t).toArray()).filter((r) => !r.deleted_at).sort((a, b) => about(a) - about(b) || String(a.title).localeCompare(String(b.title))).map((r) => r.id as string);
  const [tasks, books, games, series, plans, days] = await Promise.all([of('tasks'), of('books'), of('games'), of('series'), of('plans'), of('special_days')]);
  Object.assign(ids, {
    'focus/:taskId': tasks.slice(0, 2), 'focus/book/:id': books.slice(0, 1), 'tasks/:id': tasks.slice(0, 5), 'shelf/book/:id': books.slice(0, 1), 'shelf/game/:id': games.slice(0, 1), 'shelf/comic/:id': series.slice(0, 1),
    'us/live/:id': [...plans, ...days], 'us/plan/:id': [...plans, ...days], 'us/plan/:id/edit': [...plans, ...days], 'us/plan/:id/bag': plans, 'us/days/:id': [...days, 'new'], 'us/days/:id/plan': days.slice(0, 2),
    'special/:id/plan': days.slice(0, 1), 'live/:id': days.slice(0, 1), 'saved/:id': days, 'year/:which': ['2026', 'example'], 'plan/:step': ['1', '2', '3'], 'why/:step?': ['', 'talk'],
    'me/settings/:page': [...MENU, ...BEHIND].map((p) => p.id),
  });
  return ['/', ...ROUTES.flatMap((r) => (r.includes(':') ? (ids[r] ?? [`no example for ${r}`]).map((id) => `/${r.replace(/:\w+\??/, id)}`) : [`/${r}`]))];
}

async function fill(): Promise<void> {
  await seedDemo();
  await seedPlans('day');
  await updateSettings({ partnerName: HER });
  await addTask({ title: `Buy ${HER} a scarf`, list: 'personal', due_date: null, estimate_min: 20, quadrant: 1, steps: [`Ask ${HER}’s sister`, 'Pay'], plan_day: DAY, plan_time: '18:00' });
  await addTask({ title: 'Book a table for our anniversary', list: 'personal', due_date: DAY, estimate_min: 10, quadrant: 2, steps: [] });
  await addNote(`Ask ${HER} about Sunday`);
  await addNote('Movie night with Ar on Friday?');
  const dinner = await addPlan({ title: `Dinner with ${HER}`, start_date: DAY, time: '20:30', kind: 'dinner', place: `${HER}’s favourite`, with_name: HER, bag: [] });
  await addToBag(dinner.id, `Present for ${HER}`);
  await addPlan({ title: 'Lunch with Ar', start_date: '2026-12-26', time: '13:00', kind: 'dinner', with_name: 'Ar' });
  await addSpecialDay({ kind: 'date_day', title: 'Date day', date: DAY, time: '19:00', plan: [{ id: 'a', time: '19:00', title: `Meet ${HER}`, place: `${HER}’s place`, tickets: null }] });
  await addSpecialDay({ kind: 'movie_night', title: 'Movie night with {partner}', date: DAY, time: '21:30', film: 'The Long Tide' });
  await addSpecialDay({ kind: 'birthday', group: 'partner', title: `${HER}’s birthday`, date: '1998-12-23', repeat_yearly: true });
  await addSpecialDay({ kind: 'birthday', group: 'friend', title: 'Kabir’s birthday', date: '1996-12-24', repeat_yearly: true });
  await addSpecialDay({ kind: 'anniversary', title: 'One year since we made it official', date: '2026-01-03', repeat_yearly: true, since_year: 2026 });
  await addPartnerNote('likes', `${HER} likes kites`);
}

describe('with "Only my own things" on', () => {
  let list: string[] = [];
  beforeAll(async () => {
    vi.useFakeTimers({ toFake: ['Date'] });
    at('16:10');
    await Promise.all(db.tables.map((t) => t.clear()));
    await ensureSeeded();
    await fill();
    list = await pages();
  }, 30_000);
  beforeEach(() => {
    vi.useFakeTimers({ toFake: ['Date'] });
    at('16:10');
    localStorage.setItem('lt-planned', DAY);
    useThemeStore.setState({ theme: 'vice' });
  });
  afterEach(() => {
    useOnlyMine.setState({ until: null });
    vi.useRealTimers();
  });

  it('there is an example for every page', () => expect(list.filter((p) => p.startsWith('no example') || p.includes('no example'))).toEqual([]));

  it('the pages without it do say something: the search below looks at the right things', async () => {
    // On a busy computer the page can still be on its way when it first looks finished.
    let out: string[] = [];
    for (let i = 0; i < 4 && !(out.some((o) => /two of you/.test(o)) && out.some((o) => /heart/.test(o))); i += 1) {
      cleanup();
      out = await open('/us');
    }
    expect(out.some((o) => /two of you/.test(o))).toBe(true);
    expect(out.some((o) => /heart/.test(o))).toBe(true);
  }, 30_000);

  for (const wide of [false, true])
    it(`no page on the ${wide ? 'laptop' : 'phone'}`, async () => {
      const media = window.matchMedia;
      if (wide) window.matchMedia = ((q: string) => ({ media: q, matches: /min-width/.test(q), addEventListener() {}, removeEventListener() {} })) as never;
      await act(async () => void (await hideFor('tomorrow')));
      const wrong: string[] = [];
      for (const p of list) {
        const out = await open(p);
        if (out.length) wrong.push(`${p}  ${out.join('  |  ')}`);
        cleanup();
      }
      window.matchMedia = media;
      none(wrong);
    }, 120_000);

  // From the phone's own app; and what the laptop makes for a phone that hides it, while the laptop itself shows all.
  for (const from of ['phone', 'laptop'] as const) it(`no widget and no screen of the watch, in no world, at no time of these days (from the ${from})`, async () => {
    await act(async () => void (await hideFor(from === 'phone' ? 'tomorrow' : 'off')));
    // No account in here: nothing to wait for.
    useSync.setState({ status: 'off' });
    const wrong: string[] = [];
    const times = [[DAY, '10:00'], [DAY, '16:10'], [DAY, '19:05'], [DAY, '20:40'], [DAY, '21:40'], [DAY, '23:50'], ['2026-12-23', '09:00'], ['2026-12-26', '12:30'], ['2027-01-03', '11:00']];
    for (const [i, [day, hm]] of times.entries()) {
        const theme = THEMES[i % 3];
        at(hm, day);
        useThemeStore.setState({ theme });
        saved.last = null;
        const laptop = () => void (saved.last = useSnapshot()());
        const { unmount } = renderHook(from === 'phone' ? () => useWidgets() : laptop, { wrapper: ({ children }) => <MemoryRouter><HiddenAs value={from === 'phone' ? null : true}>{children}</HiddenAs></MemoryRouter> });
        // Everything has been read from the database.
        if (from === 'laptop') await act(async () => void (await new Promise((r) => setTimeout(r, 900))));
        await waitFor(() => expect(saved.last).not.toBeNull(), { timeout: 4000 });
        const s = saved.last as WidgetSnapshot;
        // What can be seen: every text in it. Addresses, ids and the names of kinds are not.
        const texts: string[] = [];
        const walk = (v: unknown, key: string) => {
          if (typeof v === 'string') {
            if (!/^(id|key|route|kind|to|target|ref|day|art|plan|icon|channel)$/.test(key)) texts.push(v);
            if (/^(art|picture|scene|icon)$/.test(key) && /^(date|movie|apart|dinner|wedding_2|cinema_2|show_2|comic_2|flight_2|train_2|bus_2|car_2|ferry_2|bike_2|us)(-|$)/.test(v)) wrong.push(`${theme} ${day} ${hm}: picture ${v} (${key})`);
          } else if (Array.isArray(v)) v.forEach((x) => walk(x, key));
          else if (v && typeof v === 'object') Object.entries(v).forEach(([k, x]) => walk(x, k));
        };
        walk(s, '');
        const both = EVERY.filter((p) => soloOf(p) !== p).map(pictureNumber);
        for (const m of s.watch.now) if (both.includes(m.n)) wrong.push(`${theme} ${day} ${hm}: the watch shows picture ${m.n}`);
        wrong.push(...found(texts.join(' \n ')).map((f) => `${theme} ${day} ${hm}: ${f}`));
        unmount();
      }
    none([...new Set(wrong)]);
  }, 60_000);

  it('the search doesn’t find it, by no word', async () => {
    await act(async () => void (await hideFor('hour')));
    const media = window.matchMedia;
    window.matchMedia = ((q: string) => ({ media: q, matches: /min-width/.test(q), addEventListener() {}, removeEventListener() {} })) as never;
    const wrong: string[] = [];
    await open('/');
    await act(async () => void fireEvent.keyDown(window, { key: 'k', ctrlKey: true }));
    const box = await screen.findByRole('combobox');
    for (const q of [HER, 'together', 'anniversary', 'date', 'movie', 'two', 'partner', 'things', 'ideas', 'birthday', 'day', 'us', 'plan', 'only my']) {
      await act(async () => void fireEvent.change(box, { target: { value: q } }));
      await settle();
      const hits = [...document.querySelectorAll('[role=option]')].map((e) => e.textContent ?? '');
      // What he typed himself may be offered as a new task.
      const own = hits.filter((h) => !h.includes(q) || q.length > 3 ? !/^(Add|“)/.test(h) : false);
      const out = found(own.join(' \n '));
      if (out.length) wrong.push(`${q}: ${out.join(' | ')}`);
      if (q === 'only my') expect(hits.join()).toContain('Only my own things');
    }
    window.matchMedia = media;
    none(wrong);
    expect(FIND.some((f) => f.two)).toBe(true);
  }, 30_000);

  it('the wrap leaves out what is about the two of them', async () => {
    const { onlyMineYear } = await import('../rules/year');
    const y = onlyMineYear(exampleYear('vice'));
    expect(found(JSON.stringify(Object.values(y).filter((v) => typeof v === 'string')))).toEqual([]);
  });

  it('nothing was changed: afterwards everything is back', async () => {
    const before = JSON.stringify(await db.special_days.toArray()) + JSON.stringify(await db.plans.toArray());
    await act(async () => void (await hideFor('half')));
    await open('/us');
    cleanup();
    await act(async () => void (await hideFor('off')));
    const out = await open('/us');
    expect(out.length).toBeGreaterThan(2);
    expect(JSON.stringify(await db.special_days.toArray()) + JSON.stringify(await db.plans.toArray())).toBe(before);
    expect((await getSettings()).partnerName).toBe(HER);
  });

  it('comes back only when the app comes back into sight after its time, and is never synced', async () => {
    const off = watchOnlyMine(false);
    await act(async () => void (await switchOnlyMine()));
    expect(isHidden()).toBe(true);
    expect(JSON.stringify(await getSettings())).not.toMatch(/only-mine/);
    at('17:30');
    await settle();
    expect(isHidden()).toBe(true); // someone may be looking
    act(() => void document.dispatchEvent(new Event('visibilitychange')));
    expect(isHidden()).toBe(false);
    off();
    await act(async () => void (await switchOnlyMine()));
    await act(async () => void (await switchOnlyMine()));
    expect(isHidden()).toBe(false);
  });

  it('a day that is on now has the words of its plan, and a reminder shows its one thing when he asks', async () => {
    const day = (await db.special_days.toArray()).find((d) => d.title === 'Date day')!;
    await startLive(day.id);
    await act(async () => void (await hideFor('hour')));
    expect(await open(`/us/live/${day.id}`)).toEqual([]);
    expect(await screen.findByRole('heading', { name: 'Day out' })).toBeTruthy();
    cleanup();
    const hers = (await db.special_days.toArray()).find((d) => d.title === `${HER}’s birthday`)!;
    await open(`/saved/${hers.id}`);
    expect(await screen.findByRole('heading', { name: 'Something you saved is tomorrow' })).toBeTruthy();
    await act(async () => void fireEvent.click(screen.getByRole('button', { name: 'Show it' })));
    expect(screen.getByRole('heading', { name: `${HER}’s birthday` })).toBeTruthy();
    expect(isHidden()).toBe(true);
  });
});
