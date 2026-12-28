// Twelve hours everywhere (docs/FEATURE-ROUND-4.md, "Done when" 6): no page, note, widget or screen of
// the watch says "15:30", with the example data on all of them.
import { act, cleanup, renderHook, waitFor } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { afterEach, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest';
import { ensureSeeded } from '../data/base';
import { db } from '../data/db';
import { useSync } from '../data/sync/syncStore';
import { startLive } from '../data/specialDaysRepo';
import { startFocus } from '../data/tasksRepo';
import { useThemeStore } from '../theme/themeStore';
import { asLaptop, at, DAY, fill, openPage, pages } from './everyPage.fixture';
import { useWidgets } from './useWidgets';

const saved = vi.hoisted(() => ({ last: null as unknown }));
vi.mock('../platform/widgets', async (real) => ({ ...(await real<object>()), saveWidgetSnapshot: async (s: unknown) => void (saved.last = s) }));

/** 15:30, 9:05 or 00:30 without am or pm behind it. "3:30 to 4:15 pm" is right. */
const RAW = /(?<![\d:])([01]?\d|2[0-4]):[0-5]\d(?![\d:])(?! ?(am|pm)\b)(?! to \d{1,2}:\d\d (am|pm)\b)/;
const raw = (text: string): string | null => {
  const m = RAW.exec(text);
  return m ? text.slice(Math.max(0, m.index - 30), m.index + 30) : null;
};
it('knows a time in 24 hours when it sees one', () => {
  expect(['at 15:30', '9:05', 'from 00:30 on', '1:00 to 2:00'].every(raw)).toBe(true);
  expect(['3:30 pm', '3:30 to 4:15 pm', '11:30 am to 12:15 pm', 'Step 2 of 4', '2026-12-22T15:30:00'].some(raw)).toBe(false);
});

/** What each element says itself and what it is called; a clock that counts down is no time of day. */
function seen(): string[] {
  const out: string[] = [];
  for (const e of document.body.querySelectorAll('*')) {
    if (e.closest('[role=timer], script, style')) continue;
    const own = [...e.childNodes].filter((n) => n.nodeType === 3).map((n) => n.textContent).join('');
    const names = ['aria-label', 'aria-valuetext', 'title', 'placeholder', 'alt'].map((a) => e.getAttribute(a) ?? '');
    // The phone's own clock keeps its value as HH:MM, and nobody sees it.
    const typed = e instanceof HTMLInputElement && e.type !== 'time' ? e.value : '';
    for (const t of [own, typed, ...names]) if (raw(t)) out.push(raw(t)!);
  }
  return [...new Set(out)];
}

describe('with the example data', () => {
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
  });
  afterEach(() => void vi.useRealTimers());

  for (const wide of [false, true])
    it(`no page on the ${wide ? 'laptop' : 'phone'}`, async () => {
      const back = wide ? asLaptop() : () => undefined;
      const wrong: string[] = [];
      for (const p of list) {
        await openPage(p);
        const out = seen();
        if (out.length) wrong.push(`${p}  ${out.join('  |  ')}`);
        cleanup();
      }
      back();
      expect(wrong.join('\n')).toBe('');
    }, 120_000);

  it('no note, no widget and no screen of the watch, at no time of these days', async () => {
    useSync.setState({ status: 'off' });
    useThemeStore.setState({ theme: 'vice' });
    const wrong: string[] = [];
    const look = async (when: string) => {
      saved.last = null;
      const { unmount } = renderHook(() => useWidgets(), { wrapper: ({ children }) => <MemoryRouter>{children}</MemoryRouter> });
      await waitFor(() => expect(saved.last).not.toBeNull(), { timeout: 4000 });
      const walk = (v: unknown, key: string) => {
        if (typeof v === 'string') return void (!/^(id|key|route|at|time|updatedAt|day)$/.test(key) && !/^\d{4}-\d\d-\d\d/.test(v) && raw(v) && wrong.push(`${when} ${key}: ${raw(v)}`));
        if (Array.isArray(v)) v.forEach((x) => walk(x, key));
        else if (v && typeof v === 'object') Object.entries(v).forEach(([k, x]) => walk(x, k));
      };
      walk(saved.last, '');
      unmount();
    };
    for (const [day, hm] of [[DAY, '10:00'], [DAY, '16:10'], [DAY, '20:40'], [DAY, '23:50'], ['2026-12-23', '09:00'], ['2026-12-26', '12:30'], ['2027-01-03', '11:00']]) {
      at(hm, day);
      await look(`${day} ${hm}`);
    }
    at('16:10');
    await act(async () => void (await startFocus((await db.tasks.toArray()).find((t) => t.status === 'open')!.id, 25)));
    await act(async () => void (await startLive((await db.special_days.toArray()).find((d) => d.title === 'Date day')!.id)));
    await look('with a clock and a date on');
    expect([...new Set(wrong)].join('\n')).toBe('');
  }, 60_000);
});
