// When pictures may move. They rest when the app is hidden, 30 seconds after the last touch, while
// the battery is being saved, and behind an open sheet. (Reduce motion never starts them.)
import { useEffect } from 'react';
import { create } from 'zustand';

export const SETTLE_MS = 30_000;

interface BatteryLike extends EventTarget {
  charging: boolean;
  level: number;
}
/** Below this, off the charger, phones switch battery saver on: the web can't ask directly. */
const LOW = 0.15;

interface Stillness {
  /** Nobody touched anything for a while. */
  idle: boolean;
  hidden: boolean;
  /** Battery saver: Android tells us (NativeBridge), elsewhere a guess. */
  saving: boolean;
  /** Open sheets and dialogs. */
  covers: number;
}
export const useStillness = create<Stillness>()(() => ({ idle: false, hidden: false, saving: false, covers: 0 }));

export const setBatterySaver = (saving: boolean): void => useStillness.setState({ saving });

/** While a sheet is open, the picture behind it stands still. */
export function useCover(open = true): void {
  useEffect(() => {
    if (!open) return;
    useStillness.setState((s) => ({ covers: s.covers + 1 }));
    return () => useStillness.setState((s) => ({ covers: s.covers - 1 }));
  }, [open]);
}

let last = 0;
let timer: ReturnType<typeof setTimeout> | undefined;
function touched(): void {
  last = Date.now();
  if (useStillness.getState().idle) useStillness.setState({ idle: false });
  if (timer === undefined) timer = setTimeout(rest, SETTLE_MS);
}
function rest(): void {
  const left = last + SETTLE_MS - Date.now();
  timer = left > 0 ? setTimeout(rest, left + 20) : undefined;
  if (left <= 0) useStillness.setState({ idle: true });
}

/** Starts watching. Returns a function that stops. */
export function watchStillness(): () => void {
  const opts = { passive: true, capture: true } as const;
  const events = ['pointerdown', 'keydown', 'wheel', 'touchmove', 'focus'] as const;
  events.forEach((e) => window.addEventListener(e, touched, opts));
  const shown = () => {
    useStillness.setState({ hidden: document.hidden });
    if (!document.hidden) touched();
  };
  document.addEventListener('visibilitychange', shown);
  shown();
  const getBattery = (navigator as { getBattery?: () => Promise<BatteryLike> }).getBattery;
  void getBattery?.call(navigator).then(
    (b) => {
      const check = () => setBatterySaver(!b.charging && b.level <= LOW);
      check();
      b.addEventListener('levelchange', check);
      b.addEventListener('chargingchange', check);
    },
    () => {},
  );
  return () => {
    clearTimeout(timer);
    timer = undefined;
    events.forEach((e) => window.removeEventListener(e, touched, opts));
    document.removeEventListener('visibilitychange', shown);
  };
}
