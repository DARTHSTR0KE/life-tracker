// The window of the pop-up is as big as what it shows. What comes next is laid out out of sight and
// measured, then the window changes once, and then it is shown: never cut off, never an in-between picture.
// Measured once for each change; following the content made Windows loop.
import { useEffect, useRef, useState, type ReactNode } from 'react';
import { flushSync } from 'react-dom';
import { BIGGER, setPanelWindowSize } from '../../platform/desktop';
import { panelBox, windowSteps, type PanelBox, type PanelShow } from '../../rules/panel';
import s from './panel.module.css';

export interface Look {
  show: PanelShow;
  /** What its height depends on: another key is measured again. */
  key: string;
  /** `above`: what the mentor says has room above the strip. */
  node: (above: boolean) => ReactNode;
}

/** How big it is, laid out. Without a layout (tests): the first guess. */
export function measured(el: HTMLElement | null, guess: PanelBox): PanelBox {
  const height = Math.ceil(el?.getBoundingClientRect().height ?? 0);
  if (!el || !height) return guess;
  const strip = el.querySelector<HTMLElement>('[data-strip]');
  return { width: guess.width, height, above: strip ? Math.round(strip.getBoundingClientRect().top - el.getBoundingClientRect().top) : 0 };
}

/** The window for it, when everything in it is so much bigger. */
export const grown = (b: PanelBox, by: number): PanelBox => ({ width: Math.ceil(b.width * by), height: Math.ceil(b.height * by), above: Math.round(b.above * by) });

export function usePanelWindow(want: Look, big: boolean): ReactNode {
  const [drawn, setDrawn] = useState(want);
  const [above, setAbove] = useState(true);
  const [trying, setTrying] = useState<Look | null>(null);
  const probe = useRef<HTMLDivElement>(null);
  const now = useRef<PanelBox | null>(null);
  const queue = useRef<Promise<void>>(Promise.resolve());
  // One after another, so that two quick changes can't get into each other.
  useEffect(() => {
    queue.current = queue.current
      .then(async () => {
        let box = panelBox(want.show);
        if (want.show.kind !== 'open') {
          flushSync(() => setTrying(want));
          await document.fonts?.ready;
          box = measured(probe.current, box);
          flushSync(() => setTrying(null));
        }
        box = grown(box, big ? BIGGER : 1);
        for (const step of now.current ? windowSteps(now.current, box) : (['draw', 'resize'] as const)) {
          if (step === 'draw') flushSync(() => setDrawn(want));
          else {
            const room = await setPanelWindowSize(box, want.show.kind !== 'open').catch(() => true);
            if (box.above) setAbove(room);
          }
        }
        now.current = box;
      })
      .catch(() => undefined);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [want.key, big]);
  // The same thing, with what changed on it since (the minutes): at once.
  const look = drawn.key === want.key ? want : drawn;
  return (
    <div className={s.stage} data-kind={look.show.kind}>
      {look.node(above)}
      {trying && (
        <div ref={probe} className={s.probe} aria-hidden inert>
          {trying.node(true)}
        </div>
      )}
    </div>
  );
}
