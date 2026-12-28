// The pop-up of the laptop (docs/FEATURE-ROUND-4.md § 7, § 8): how big, when a question may come up on
// it, how long it hides, its two keys. Where its window stands is src-tauri/src/popup.rs.

export type PopupSize = 'tiny' | 'small' | 'open';
/** What this laptop remembers about its pop-up. Never synced. */
export interface PopupPrefs {
  size: PopupSize;
  /** See-through when he doesn't use it. */
  fade: boolean;
  /** Not seen when he shares his screen. */
  private: boolean;
  /** "Ctrl+Shift+Space": something to add; null: off. */
  add: string | null;
  /** Shows and hides it. */
  show: string | null;
  /** Hidden until then (ms). */
  till: number | null;
}
export const POPUP: PopupPrefs = { size: 'small', fade: true, private: true, add: 'Ctrl+Shift+Space', show: 'Ctrl+Shift+L', till: null };

export function popupPrefs(x: unknown): PopupPrefs {
  const p = (typeof x === 'object' && x ? x : {}) as Partial<PopupPrefs>;
  const key = (v: unknown, normal: string | null) => (v === null || (typeof v === 'string' && v) ? (v as string | null) : normal);
  return {
    size: p.size === 'tiny' || p.size === 'open' ? p.size : 'small',
    fade: p.fade !== false,
    private: p.private !== false,
    add: key(p.add, POPUP.add),
    show: key(p.show, POPUP.show),
    till: typeof p.till === 'number' ? p.till : null,
  };
}

const S = 1000;
export const COME = {
  /** The ring glows this long before the card comes. */
  glow: 5 * S,
  /** While he types it waits for so long without a key or a click … */
  still: 10 * S,
  /** … but not longer than this. */
  most: 120 * S,
  /** See-through after so long without the mouse. */
  fade: 10 * S,
} as const;
/**
 * May the card come now? `for`: how long the question has been waiting, `idle`: since his last key or
 * click anywhere, `busy`: he pulls the pop-up or writes in it.
 */
export const mayCome = (i: { for: number; idle: number; busy: boolean }): boolean => !i.busy && i.for >= COME.glow && (i.idle >= COME.still || i.for >= COME.most);

export type Where = 'main' | 'panel';
/**
 * The one place on the laptop that asks. What he opened himself is where he opened it, until he goes to
 * the other window; a question by itself is in the app when that is in front, else on the pop-up.
 */
export const whereAsked = (front: boolean, opened: Where | null): Where => opened ?? (front ? 'main' : 'panel');

/** × and the first choice of "Hide it". */
export const HIDE_MIN = 30;
/** It is back this long before what he hid it for. */
const BEFORE = 5;
export interface Hiding { label: string; till: number }
/** How long it can hide: 30 minutes, until his next event, or all day. `next`: when that begins (ms). `morning`: when tomorrow begins. */
export function hidings(now: number, next: { title: string; at: number; clock: string } | null, morning: number): Hiding[] {
  const back = next ? next.at - BEFORE * 60 * S : 0;
  return [
    { label: `${HIDE_MIN} min`, till: now + HIDE_MIN * 60 * S },
    ...(next && back > now + 60 * S ? [{ label: `Until ${next.title}, ${next.clock}`, till: back }] : []),
    { label: 'Today', till: morning },
  ];
}

const NAMES: Record<string, string> = { ' ': 'Space', ArrowUp: 'Up', ArrowDown: 'Down', ArrowLeft: 'Left', ArrowRight: 'Right' };
/** The keys he pressed, as Windows wants to hear them. Null: not enough yet, or one that would take away a normal key. */
export function keysOf(e: { key: string; code: string; ctrlKey: boolean; altKey: boolean; shiftKey: boolean; metaKey: boolean }): string | null {
  const letter = /^Key([A-Z])$/.exec(e.code)?.[1] ?? /^Digit(\d)$/.exec(e.code)?.[1] ?? /^(F\d{1,2})$/.exec(e.code)?.[1] ?? NAMES[e.key];
  if (!letter || e.metaKey || !(e.ctrlKey || e.altKey)) return null;
  return [e.ctrlKey && 'Ctrl', e.altKey && 'Alt', e.shiftKey && 'Shift', letter].filter(Boolean).join('+');
}
/** "Ctrl Shift L", as he reads it. */
export const sayKeys = (keys: string): string => keys.split('+').join(' ');

export interface Box { width: number; height: number }
/**
 * From one thing to the next with one change of size: a bigger window first and then what is in it;
 * something smaller is drawn first, and then the window shrinks around it.
 */
export function stepsTo(from: Box | null, to: Box): ('resize' | 'draw')[] {
  if (!from) return ['draw', 'resize'];
  if (from.width === to.width && from.height === to.height) return ['draw'];
  // Wider but lower, or the other way round: it is drawn cut off for no moment.
  return to.width >= from.width && to.height >= from.height ? ['resize', 'draw'] : to.width <= from.width && to.height <= from.height ? ['draw', 'resize'] : ['resize', 'draw'];
}
