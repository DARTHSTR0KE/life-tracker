// Seconds for what is drawn over a picture. It usually just runs; the yearly wrap can hold it.
import { createContext, useContext, useLayoutEffect, useRef } from 'react';

export interface Clock {
  /** In seconds. It stands still while he holds the picture. */
  now(): number;
}
export const ClockContext = createContext<Clock>({ now: () => performance.now() / 1000 });
export const useClock = (): Clock => useContext(ClockContext);

/** One that stands still while `held`. */
export function useHeldClock(held: boolean): Clock {
  const s = useRef({ at: 0, from: performance.now(), held: false });
  useLayoutEffect(() => {
    const c = s.current;
    if (c.held === held) return;
    const t = performance.now();
    if (held) c.at += (t - c.from) / 1000;
    c.from = t;
    c.held = held;
  }, [held]);
  return useRef<Clock>({ now: () => s.current.at + (s.current.held ? 0 : (performance.now() - s.current.from) / 1000) }).current;
}

/** Draws every frame from now on until `until` seconds have passed; with `still` the end at once. */
export function useFrames(draw: (t: number) => void, until: number, still: boolean): void {
  const clock = useClock();
  const d = useRef(draw);
  d.current = draw;
  useLayoutEffect(() => {
    d.current(still ? until : 0);
    if (still) return;
    const start = clock.now();
    let frame = 0;
    const step = () => {
      const t = clock.now() - start;
      d.current(Math.min(t, until));
      if (t < until) frame = requestAnimationFrame(step);
    };
    frame = requestAnimationFrame(step);
    return () => cancelAnimationFrame(frame);
  }, [clock, until, still]);
}
