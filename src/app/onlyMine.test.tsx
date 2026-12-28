// "Only my own things" (docs/FEATURE-ROUND-3.md § 9): every page, the pop-up, the widgets and the watch,
// with days and plans for two saved, and not one word, picture or heart about the two of them.
import { act, cleanup, fireEvent, renderHook, screen, waitFor } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { afterEach, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest';
import { exampleYear } from '../content/yearExample';
import { ICONS } from '../components/icons.gen';
import { ensureSeeded, getSettings } from '../data/base';
import { db } from '../data/db';
import { hideFor, HiddenAs, isHidden, useOnlyMine, watchOnlyMine } from '../data/onlyMine';
import { startLive } from '../data/specialDaysRepo';
import { useSync } from '../data/sync/syncStore';
import { soloOf } from '../rules/onlyMine';
import { PICTURES as EVERY } from '../rules/scene';
import { pictureNumber } from '../rules/watchPictures';
import type { WidgetSnapshot } from '../rules/widgets';
import { useThemeStore } from '../theme/themeStore';
import { THEMES } from '../theme/vocabulary';
import { asLaptop, at, DAY, fill, HER, openPage, pages, settle } from './everyPage.fixture';
import { FIND } from './settings/pages';
import { switchOnlyMine } from './onlyMine';
import { useSnapshot } from './useSnapshot';
import { useWidgets } from './useWidgets';

const saved = vi.hoisted(() => ({ last: null as unknown }));
vi.mock('../platform/widgets', async (real) => ({ ...(await real<object>()), saveWidgetSnapshot: async (s: unknown) => void (saved.last = s) }));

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
async function open(path: string): Promise<string[]> {
  await openPage(path);
  return seen();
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
      const back = wide ? asLaptop() : () => undefined;
      await act(async () => void (await hideFor('tomorrow')));
      const wrong: string[] = [];
      for (const p of list) {
        const out = await open(p);
        if (out.length) wrong.push(`${p}  ${out.join('  |  ')}`);
        cleanup();
      }
      back();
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
    const back = asLaptop();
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
    back();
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
