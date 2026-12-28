// Which of the mentor's lines comes (docs/FEATURE-ROUND-4.md § 11): the one used longest ago, so that
// nothing is said twice in a row and all of them come before one comes again.

/** What was said for one moment in one world: the numbers of the lines, the last one last. `key`: what the last one was about. */
export interface Used {
  order: readonly number[];
  key: string | null;
}
export const UNUSED: Used = { order: [], key: null };

/** The line that is next, out of `n`: one that never came, in their order, else the one longest ago. */
export function nextLine(u: Used, n: number): number {
  for (let i = 0; i < n; i++) if (!u.order.includes(i)) return i;
  return u.order.find((i) => i < n) ?? 0;
}
/** The line about `key`: the same as long as it is about the same. `set`: another device has said it already with this one. */
export function lineAbout(u: Used, key: string, n: number, set: number | null = null): { at: number; used: Used } {
  const last = u.order.at(-1);
  if (set === null && u.key === key && last !== undefined && last < n) return { at: last, used: u };
  const at = set !== null && set < n ? set : nextLine(u, n);
  if (u.key === key && last === at) return { at, used: u };
  return { at, used: { order: [...u.order.filter((i) => i !== at), at], key } };
}
