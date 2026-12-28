import 'fake-indexeddb/auto';
import { beforeEach, expect, it, vi } from 'vitest';
import type { BuzzLine } from './buzz';

const world = vi.hoisted(() => ({ status: {} as Record<string, unknown>, why: null as string | null, asked: 0, set: true, heardAt: 5, sent: 1, device: 'd1' as string | undefined }));
vi.mock('../../platform/watch', () => ({
  watchStatus: async () => world.status,
  testWatch: async () => (world.asked++, world.why),
}));
vi.mock('../../platform/live', () => ({ liveStatus: async () => ({ set: world.set, heardAt: world.heardAt }) }));
vi.mock('../../data/live', () => ({
  liveDevice: async () => world.device,
  wake: async (o: unknown) => {
    expect(o).toEqual({ device: 'd1', test: true });
    if (world.sent) world.heardAt++;
    return { set: true, sent: world.sent };
  },
}));
const { buzzMyWatch } = await import('./buzz');
const marks = (l: BuzzLine[]) => l.map((x) => x.state).join(' ');
const go = () => buzzMyWatch(() => {}, async () => {});

beforeEach(() => {
  Object.assign(world, { status: { near: true, app: true, old: false }, why: null, asked: 0, set: true, heardAt: 5, sent: 1, device: 'd1' });
});

it('all is well: five ticks, one after another', async () => {
  const seen: string[] = [];
  expect(marks(await buzzMyWatch((l) => seen.push(marks(l)), async () => {}))).toBe('ok ok ok ok ok');
  expect(seen[0]).toBe('wait wait wait wait wait');
  expect(seen).toHaveLength(6);
});

it('stops where it gets stuck, and says what to do there', async () => {
  world.status = { near: false, app: true };
  let l = await go();
  expect(marks(l)).toBe('no wait wait wait ok');
  expect(l[0]!.todo).toBe('Bring it closer, or open Galaxy Wearable.');
  world.status = { near: true, app: true, old: true };
  l = await go();
  expect(marks(l)).toBe('ok no wait wait ok');
  world.status = { near: true, app: false };
  expect(marks(await go())).toBe('ok no wait wait ok');
  expect(world.asked).toBe(0);
});

it('the watch says why it stayed silent', async () => {
  world.why = 'charging';
  let l = await go();
  expect(marks(l)).toBe('ok ok no no ok');
  expect([l[2]!.todo, l[3]!.todo]).toEqual(['Your watch is charging. It buzzes again when you wear it.', 'So the phone rang.']);
  world.why = 'none';
  l = await go();
  expect(marks(l)).toBe('ok ok wait no ok');
  expect(l[3]!.todo).toBe('Your watch didn’t answer. Open Life Tracker on the watch once, then try again.');
});

it('without Firebase, signed out, or when no message arrives: it works while the app is open', async () => {
  world.set = false;
  expect(marks(await go())).toBe('ok ok ok ok no');
  world.set = true;
  world.device = undefined;
  expect(marks(await go())).toBe('ok ok ok ok no');
  world.device = 'd1';
  world.sent = 0;
  const l = await go();
  expect(marks(l)).toBe('ok ok ok ok no');
  expect(l[4]!.todo).toBe('It works while the app is open.');
});
