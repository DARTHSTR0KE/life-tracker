import 'fake-indexeddb/auto';
import { beforeEach, expect, it, vi } from 'vitest';
import type { BuzzLine } from './buzz';

const world = vi.hoisted(() => ({ status: {} as Record<string, unknown>, tested: {} as Record<string, unknown>, asked: 0, set: true, heardAt: 5, sent: 1, device: 'd1' as string | undefined }));
vi.mock('../../platform/watch', () => ({
  watchStatus: async () => world.status,
  testWatch: async () => (world.asked++, world.tested),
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
  Object.assign(world, { status: { near: true, app: true, old: false }, tested: { answered: true, may: true, full: true, quiet: false, buzzed: true }, asked: 0, set: true, heardAt: 5, sent: 1, device: 'd1' });
});

it('all is well: six ticks, one after another', async () => {
  const seen: string[] = [];
  expect(marks(await buzzMyWatch((l) => seen.push(marks(l)), async () => {}))).toBe('ok ok ok ok ok ok');
  expect(seen[0]).toBe('wait wait wait wait wait wait');
  expect(seen).toHaveLength(7);
});

it('stops where it gets stuck, and says what to do there', async () => {
  world.status = { near: false, app: true };
  let l = await go();
  expect(marks(l)).toBe('no wait wait wait wait ok');
  expect(l[0]!.todo).toBe('Bring it closer, or open Galaxy Wearable.');
  world.status = { near: true, app: true, old: true };
  l = await go();
  expect(marks(l)).toBe('ok no wait wait wait ok');
  world.status = { near: true, app: false };
  expect(marks(await go())).toBe('ok no wait wait wait ok');
  expect(world.asked).toBe(0);
});

it('the watch says why it stayed silent', async () => {
  world.tested = { answered: true, may: false, full: true, quiet: false, buzzed: false };
  expect(marks(await go())).toBe('ok ok no ok no ok');
  world.tested = { answered: true, may: true, full: true, quiet: true, buzzed: false };
  expect(marks(await go())).toBe('ok ok ok no no ok');
  // Its question may not fill the screen, but it does buzz.
  world.tested = { answered: true, may: true, full: false, quiet: false, buzzed: true };
  expect(marks(await go())).toBe('ok ok no ok ok ok');
  world.tested = { answered: false, may: false, full: false, quiet: false, buzzed: false };
  const l = await go();
  expect(marks(l)).toBe('ok ok wait wait no ok');
  expect(l[4]!.todo).toBe('No answer from the watch. Open Life Tracker there once, then try again.');
});

it('without Firebase, signed out, or when no message arrives: it works while the app is open', async () => {
  world.set = false;
  expect(marks(await go())).toBe('ok ok ok ok ok no');
  world.set = true;
  world.device = undefined;
  expect(marks(await go())).toBe('ok ok ok ok ok no');
  world.device = 'd1';
  world.sent = 0;
  const l = await go();
  expect(marks(l)).toBe('ok ok ok ok ok no');
  expect(l[5]!.todo).toBe('It works while the app is open.');
});
