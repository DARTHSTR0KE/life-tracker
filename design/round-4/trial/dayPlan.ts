// "Your day" (docs/FEATURE-DAY-PLAN.md): where a thing lands that he drags onto his day. What he drops
// stays where he dropped it; other tasks make room; what is in the calendar never moves.

/** Minutes from the day's midnight: 00:30 tonight is 1470. */
export interface DayBlock {
  id: string;
  from: number;
  len: number;
  /** From the calendar, lunch, what runs: stays where it is. */
  fixed: boolean;
}
export interface Placed {
  blocks: DayBlock[];
  /** Where it landed, and the others that made room. */
  at: number;
  moved: string[];
  /** No room for these any more: back on the list. */
  off: string[];
}

export const PLAN = { snap: 15, fine: 5, usual: 30, least: 5, most: 480 } as const;
/** The lengths of less and more. */
export const LENGTHS = [5, 10, 15, 20, 30, 45, 60, 75, 90, 120, 150, 180, 240] as const;
export const longer = (len: number): number => LENGTHS.find((l) => l > len) ?? Math.min(PLAN.most, len + 60);
export const shorter = (len: number): number => [...LENGTHS].reverse().find((l) => l < len) ?? PLAN.least;
export const snapTo = (min: number, step: number = PLAN.snap): number => Math.round(min / step) * step;

const end = (b: Pick<DayBlock, 'from' | 'len'>) => b.from + b.len;
const hits = (from: number, len: number, b: DayBlock) => from < end(b) && end({ from, len }) > b.from;
const byFrom = (a: DayBlock, b: DayBlock) => a.from - b.from;

/** The first free place of that length, from `from` on; null: none before `to`. */
export function firstFree(blocks: readonly DayBlock[], len: number, from: number, to: number): number | null {
  let at = from;
  for (const b of [...blocks].sort(byFrom)) if (hits(at, len, b)) at = end(b);
  return at + len <= to ? at : null;
}

/** The place nearest to where he let go that is clear of the calendar. */
function nearest(fixed: readonly DayBlock[], len: number, want: number, now: number, to: number): number | null {
  const start = Math.max(want, now);
  if (start + len <= to && !fixed.some((b) => hits(start, len, b))) return start;
  const spots = fixed.flatMap((b) => [b.from - len, end(b)]).concat(to - len).filter((at) => at >= now && at + len <= to && !fixed.some((b) => hits(at, len, b)));
  return spots.length ? spots.reduce((a, b) => (Math.abs(b - want) < Math.abs(a - want) ? b : a)) : null;
}

/** `now`: nothing lands before it. `to`: when he sleeps. Null: there is no room at all. */
export function drop(blocks: readonly DayBlock[], it: { id: string; len: number }, want: number, now: number, to: number): Placed | null {
  const rest = blocks.filter((b) => b.id !== it.id);
  const fixed = rest.filter((b) => b.fixed);
  const at = nearest(fixed, it.len, want, now, to);
  if (at === null) return null;
  const done: DayBlock[] = [...fixed, { id: it.id, from: at, len: it.len, fixed: false }];
  const moved: string[] = [];
  const off: string[] = [];
  // Only what is in the way moves, each as little as it has to, in the order it was.
  for (const b of rest.filter((x) => !x.fixed).sort(byFrom)) {
    if (!done.some((d) => hits(b.from, b.len, d))) {
      done.push(b);
      continue;
    }
    const free = firstFree(done, b.len, b.from, to);
    if (free === null) off.push(b.id);
    else {
      done.push({ ...b, from: free });
      moved.push(b.id);
    }
  }
  return { blocks: done.sort(byFrom), at, moved, off };
}

/** "Fit the rest in": each into the first free place, in the order of the list. What doesn't fit stays on it. */
export function fitAll(blocks: readonly DayBlock[], list: readonly { id: string; len: number }[], now: number, to: number, air = 5): DayBlock[] {
  const out = [...blocks];
  for (const t of list) {
    const at = firstFree(out, t.len + air, Math.ceil(now / air) * air, to);
    if (at !== null) out.push({ id: t.id, from: at, len: t.len, fixed: false });
  }
  return out.sort(byFrom);
}

/** What is still free between now and the evening's end. */
export function freeMin(blocks: readonly DayBlock[], now: number, to: number): number {
  let at = now;
  let free = 0;
  for (const b of [...blocks].sort(byFrom)) {
    if (b.from > at) free += Math.min(b.from, to) - at;
    at = Math.max(at, end(b));
    if (at >= to) return free;
  }
  return free + to - at;
}
