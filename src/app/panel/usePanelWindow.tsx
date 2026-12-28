// The window of the pop-up is as big as what it shows. What comes next is laid out out of sight and
// measured, then the window changes once, and then it is shown: never cut off, never an in-between picture.
// Measured once for each change; following the content made Windows loop.
import { useEffect, useRef, useState, type ReactNode } from 'react';
import { flushSync } from 'react-dom';
import { BIGGER, onPlaced, setPanelWindowSize, type Corner } from '../../platform/desktop';
import { stepsTo, type Box } from '../../rules/popup';
import s from './panel.module.css';

export interface Look {
  /** Tiny or small: it hides while the app itself is in front. */
  small: boolean;
  /** What its size depends on: another key is measured again. */
  key: string;
  node: ReactNode;
}
const FIRST: Box = { width: 376, height: 92 };

/** How big it is, laid out. Without a layout (tests): the first guess. */
export const measured = (el: HTMLElement | null): Box => {
  const r = el?.getBoundingClientRect();
  return r?.height ? { width: Math.ceil(r.width), height: Math.ceil(r.height) } : FIRST;
};
/** The window for it, when everything in it is so much bigger. */
export const grown = (b: Box, by: number): Box => ({ width: Math.ceil(b.width * by), height: Math.ceil(b.height * by) });

export function usePanelWindow(want: Look, big: boolean): ReactNode {
  const [drawn, setDrawn] = useState(want);
  const [trying, setTrying] = useState<Look | null>(null);
  const [at, setAt] = useState<Corner>({ right: true, bottom: false });
  const probe = useRef<HTMLDivElement>(null);
  const now = useRef<Box | null>(null);
  const queue = useRef<Promise<void>>(Promise.resolve());
  useEffect(() => onPlaced(setAt), []);
  // One after another, so that two quick changes can't get into each other.
  useEffect(() => {
    queue.current = queue.current
      .then(async () => {
        flushSync(() => setTrying(want));
        await document.fonts?.ready;
        const box = grown(measured(probe.current), big ? BIGGER : 1);
        flushSync(() => setTrying(null));
        for (const step of stepsTo(now.current, box)) {
          if (step === 'draw') flushSync(() => setDrawn(want));
          else setAt(await setPanelWindowSize(box, want.small).catch(() => at));
        }
        now.current = box;
      })
      .catch(() => undefined);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [want.key, big]);
  // The same thing, with what changed on it since (the minutes): at once.
  const look = drawn.key === want.key ? want : drawn;
  return (
    <>
      <div className={s.stage} data-up={at.bottom || undefined} data-left={!at.right || undefined} data-stage>
        {look.node}
      </div>
      {trying && (
        <div ref={probe} className={s.probe} aria-hidden inert>
          {trying.node}
        </div>
      )}
    </>
  );
}
