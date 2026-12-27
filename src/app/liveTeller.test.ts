import { beforeEach, describe, expect, it } from 'vitest';
import type { Woke } from '../data/live';
import type { WidgetSnapshot } from '../rules/widgets';
import { AGAIN_MS, createTeller, QUIET_MS } from './liveTeller';

// How often the phone is told (docs/FEATURE-ROUND-3.md § 12).
let t = 0;
let saves: string[];
let wakes: string[];
let answer: Woke | null;
let online: boolean;
let later: { f: () => void; at: number }[];
const make = () =>
  createTeller({
    save: async (all, mine) => {
      if (online) saves.push(`${JSON.parse(all).n}/${JSON.parse(mine).n}`);
      return online;
    },
    wake: async (urgent) => {
      wakes.push(urgent ? 'urgent' : 'calm');
      return answer;
    },
    now: () => t,
    later: (f, ms) => void later.push({ f, at: t + ms }),
  });
const snap = (n: string, clock: string | null = null) => ({ updatedAt: String(t), n, watch: { clock: clock && { id: clock, line: 'x', from: 1, min: 20 } } }) as unknown as WidgetSnapshot;

beforeEach(() => {
  t = 1_000_000;
  [saves, wakes, later] = [[], [], []];
  answer = { set: true, sent: 1 };
  online = true;
});

describe('what the laptop tells the phone', () => {
  it('a clock that starts, and one that ends, at once', async () => {
    const x = make();
    await x.tell(snap('a'), snap('b'));
    // The first after a start is only written.
    expect([saves, wakes]).toEqual([['a/b'], []]);
    x.here();
    await x.tell(snap('a', 'report'), snap('b', 'report'));
    x.here();
    await x.tell(snap('a'), snap('b'));
    expect(wakes).toEqual(['urgent', 'urgent']);
    expect(saves).toHaveLength(3);
  });
  it('everything else calmly, and once more when it was too soon', async () => {
    const x = make();
    await x.tell(snap('a'), snap('b'));
    answer = { set: true, sent: 0, later: true };
    for (const n of ['1', '2', '3']) {
      x.here();
      await x.tell(snap(n), snap('b'));
    }
    expect(saves).toEqual(['a/b', '1/b', '2/b', '3/b']);
    expect(wakes).toEqual(['calm']);
    expect(later.map((l) => l.at - t)).toEqual([AGAIN_MS]);
    answer = { set: true, sent: 1 };
    later[0].f();
    await Promise.resolve();
    expect(wakes).toEqual(['calm', 'calm']);
    // A clock doesn't wait for it.
    x.here();
    await x.tell(snap('3', 'report'), snap('b', 'report'));
    expect(wakes.at(-1)).toBe('urgent');
  });
  it('nobody for what only time changed, or what came from the other device', async () => {
    const x = make();
    await x.tell(snap('a'), snap('b'));
    t += 60_000;
    await x.tell(snap('a'), snap('b'));
    await x.tell(snap('c', 'started there'), snap('b'));
    expect(saves).toEqual(['a/b']);
    t += QUIET_MS;
    await x.tell(snap('c', 'started there'), snap('b'));
    expect([saves, wakes]).toEqual([['a/b', 'c/b'], []]);
  });
  it('what could not be saved goes with the next try, still urgent', async () => {
    const x = make();
    await x.tell(snap('a'), snap('b'));
    online = false;
    x.here();
    await x.tell(snap('a', 'report'), snap('b', 'report'));
    expect(wakes).toEqual([]);
    online = true;
    t += 90_000;
    await x.tell(snap('a', 'report'), snap('b', 'report'));
    expect([saves, wakes]).toEqual([['a/b', 'a/b'], ['urgent']]);
  });
});
