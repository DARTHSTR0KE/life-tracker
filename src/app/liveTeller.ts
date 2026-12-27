// When the laptop writes `live` and when it wakes the phone (docs/FEATURE-ROUND-3.md § 12). No React in
// here, so the times can be tested.
import type { Woke } from '../data/live';
import type { WidgetSnapshot } from '../rules/widgets';

/** What changed only because time went by goes out this often; nobody is woken for it. */
export const QUIET_MS = 15 * 60_000;
/** A change counts as made here this long: the screen follows the database a moment later. */
const HERE_MS = 30_000;
/** The function tells the phone at most this often of what is not a clock. */
export const AGAIN_MS = 5 * 60_000;

export interface TellerDeps {
  save: (all: string, mine: string) => Promise<boolean>;
  wake: (urgent: boolean) => Promise<Woke | null>;
  now: () => number;
  later: (f: () => void, ms: number) => void;
}
/** Everything but when it was made. */
const contentOf = (s: WidgetSnapshot) => JSON.stringify({ ...s, updatedAt: '' });
const clockOf = (s: WidgetSnapshot) => JSON.stringify(s.watch.clock);

export function createTeller(d: TellerDeps) {
  let hereAt = -Infinity;
  /** What the phone can have by now. */
  let saved: { content: string; clock: string; at: number } | null = null;
  /** Written, or about to be, and the phone doesn't know yet. */
  let owed: 'urgent' | 'calm' | null = null;
  let waiting = false;
  let busy = false;

  async function wakeIt(): Promise<void> {
    const what = owed;
    if (!what || (waiting && what === 'calm')) return;
    owed = null;
    const r = await d.wake(what === 'urgent');
    if (r?.later && !waiting) {
      waiting = true;
      owed ??= 'calm';
      d.later(() => {
        waiting = false;
        void wakeIt();
      }, AGAIN_MS);
    }
  }
  return {
    /** He changed something on this laptop. */
    here: () => void (hereAt = d.now()),
    /** The newest snapshots, in both versions. Call it again when it could not be saved. */
    async tell(all: WidgetSnapshot, mine: WidgetSnapshot): Promise<void> {
      if (busy) return;
      const content = contentOf(all) + contentOf(mine);
      if (content === saved?.content) return;
      const here = d.now() - hereAt < HERE_MS;
      const clock = clockOf(all);
      // The first one after a start: the phone may have missed something, but nothing urgent.
      if (here) owed = owed === 'urgent' || (saved && clock !== saved.clock) ? 'urgent' : 'calm';
      if (!owed && saved && d.now() - saved.at < QUIET_MS) return;
      busy = true;
      try {
        if (!(await d.save(JSON.stringify(all), JSON.stringify(mine)))) return;
        saved = { content, clock, at: d.now() };
        await wakeIt();
      } finally {
        busy = false;
      }
    },
  };
}
