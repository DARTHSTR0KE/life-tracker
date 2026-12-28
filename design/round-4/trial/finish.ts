// "Done around 9:40 pm" (docs/FEATURE-ROUND-4.md § 2): when he would be through with today, and what
// could wait for tomorrow. Plain rules; the same day always gives the same answer.
import { firstFree, type DayBlock } from './dayPlan';

export interface Todo {
  id: string;
  len: number;
  /** Its time today in minutes from midnight; null: none yet. */
  at: number | null;
  /** He starred it, it is due, or someone waits: it is never offered for tomorrow. */
  keep?: boolean;
}
/** Times are said in steps of five minutes. */
const STEP = 5;
/** Never more than this many at once. */
export const SPARE_MOST = 3;

/**
 * `busy`: what runs, meetings, lunch, plans. `from`: when the first one without a time can begin.
 * What has no time is laid into what is free, in the order of the list. It may go past his sleep: then
 * it says so. Null: nothing is left.
 */
export function finishAt(todo: readonly Todo[], busy: readonly DayBlock[], from: number, runs: number | null): number | null {
  const all: DayBlock[] = [...busy, ...todo.filter((t) => t.at !== null).map((t) => ({ id: t.id, from: t.at!, len: t.len, fixed: false }))];
  let last = Math.max(runs ?? 0, ...todo.map((t) => (t.at === null ? 0 : t.at + t.len)));
  for (const t of todo) {
    if (t.at !== null) continue;
    const at = firstFree(all, t.len, from, Number.POSITIVE_INFINITY)!;
    all.push({ id: t.id, from: at, len: t.len, fixed: false });
    last = Math.max(last, at + t.len);
  }
  return last ? Math.ceil(last / STEP) * STEP : null;
}

/**
 * The fewest that have to wait so that he is done by `stop`: without a time first, then the longest.
 * Empty when it fits already, or when all of it has to be today.
 */
export function canWait(todo: readonly Todo[], busy: readonly DayBlock[], from: number, runs: number | null, stop: number): string[] {
  const ends = (out: readonly string[]) => finishAt(todo.filter((t) => !out.includes(t.id)), busy, from, runs) ?? 0;
  if (ends([]) <= stop) return [];
  const free = todo.filter((t) => !t.keep).sort((a, b) => Number(a.at !== null) - Number(b.at !== null) || b.len - a.len);
  // One that is enough by itself comes before two: the shortest that does it.
  const one = [...free].reverse().find((t) => ends([t.id]) <= stop);
  if (one) return [one.id];
  const out: string[] = [];
  for (const t of free) {
    if (out.length >= SPARE_MOST || ends(out) <= stop) break;
    out.push(t.id);
  }
  return out;
}

export interface Stack<T> { from: number; len: number; items: T[] }
/** Short ones right after each other are drawn as one block, "3 quick ones", so that they can be read. */
export function stacks<T extends { from: number; len: number }>(blocks: readonly T[], short: (b: T) => boolean): Stack<T>[] {
  const out: (Stack<T> & { quick: boolean })[] = [];
  for (const b of [...blocks].sort((x, y) => x.from - y.from)) {
    const last = out.at(-1);
    const quick = short(b);
    if (quick && last?.quick && last.from + last.len === b.from) {
      last.items.push(b);
      last.len += b.len;
    } else out.push({ from: b.from, len: b.len, items: [b], quick });
  }
  return out.map(({ from, len, items }) => ({ from, len, items }));
}
