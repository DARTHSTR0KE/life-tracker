// "Add or find anything" (laptop, Ctrl K): plain matching on the device.

const wordsOf = (s: string) =>
  s
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f’']/g, '')
    .split(/[^\p{L}\p{N}]+/u)
    .filter(Boolean);

/**
 * How well `text` fits what was typed, or null when it doesn't. Every typed word must start a word
 * of the text; 0 = in the same order from the first word, 1 = from elsewhere, 2 = only inside words
 * (for three letters or more).
 */
export function findScore(typed: string, text: string): 0 | 1 | 2 | null {
  const q = wordsOf(typed);
  const t = wordsOf(text);
  if (!q.length) return null;
  if (q.every((w, i) => t[i]?.startsWith(w))) return 0;
  if (q.every((w) => t.some((x) => x.startsWith(w)))) return 1;
  if (q.every((w) => t.some((x) => x.startsWith(w) || (w.length >= 3 && x.includes(w))))) return 2;
  return null;
}

/** The best matches first; the order given breaks ties. `also` is looked at but counts a little less. */
export function findIn<T extends { title: string; also?: string }>(typed: string, items: readonly T[], max: number): T[] {
  return items
    .map((x, i) => {
      const s = findScore(typed, x.title);
      const extra = s === null && x.also ? findScore(typed, `${x.title} ${x.also}`) : null;
      return { x, i, s: s ?? (extra === null ? null : extra + 2) };
    })
    .filter((r): r is { x: T; i: number; s: number } => r.s !== null)
    .sort((a, b) => a.s - b.s || a.i - b.i)
    .slice(0, max)
    .map((r) => r.x);
}
