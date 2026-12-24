// Where each block of the laptop's day line goes, so that every name can be read and the line stays low.
export interface LineItem {
  id: string;
  x: number;
  w: number;
  done: boolean;
}
export interface LinePlace {
  /** More than one: finished around the same time, one block for all of them. */
  ids: string[];
  x: number;
  w: number;
  row: number;
  done: boolean;
  /** How wide its name may be. */
  room: number;
  /** Nothing stands under the name: it may take a second line. */
  free: boolean;
}

/** Finished things never make the line higher than this. */
const DONE_ROWS = 2;

/** `items` by x. */
export function lineUp(items: readonly LineItem[], width = Infinity, gap = 2): LinePlace[] {
  const blocks: Omit<LinePlace, 'room' | 'free'>[] = [];
  let lastDone: (typeof blocks)[number] | null = null;
  for (const it of items) {
    if (it.done && lastDone && it.x < lastDone.x + lastDone.w + gap) {
      lastDone.ids.push(it.id);
      lastDone.w = Math.max(lastDone.x + lastDone.w, it.x + it.w) - lastDone.x;
      continue;
    }
    const b = { ids: [it.id], x: it.x, w: it.w, row: -1, done: it.done };
    blocks.push(b);
    if (it.done) lastDone = b;
  }
  // What is still to come chooses first.
  const rows: (typeof blocks)[] = [];
  for (const b of [...blocks.filter((o) => !o.done), ...blocks.filter((o) => o.done)]) {
    let row = rows.findIndex((r) => r.every((o) => o.x + o.w + gap <= b.x || b.x + b.w + gap <= o.x));
    if (row < 0) row = rows.length;
    if (b.done && row >= DONE_ROWS) continue;
    b.row = row;
    (rows[row] ??= []).push(b);
  }
  return blocks
    .filter((b) => b.row >= 0)
    .map((b) => {
      const next = Math.min(width, ...rows[b.row].filter((o) => o.x > b.x).map((o) => o.x));
      const end = Math.min(next, b.x + 150);
      const below = rows.slice(b.row + 1).flat().some((o) => o.x < end && o.x + Math.max(o.w, 60) > b.x);
      return { ...b, room: next - b.x - 4, free: b.row === 0 && !below };
    });
}
