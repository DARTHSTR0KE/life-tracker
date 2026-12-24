import { useLayoutEffect, useState, type RefObject } from 'react';

/** How much of the window the cards at the bottom take, with what is under them: the picture ends
 *  above them (ScenePlayer). `usual` is the drawing's, until it is measured. */
export function useRoom(ref: RefObject<HTMLElement | null>, usual: number): number {
  const [px, setPx] = useState(usual);
  useLayoutEffect(() => {
    const el = ref.current;
    if (!el || typeof ResizeObserver === 'undefined') return;
    const measure = () => {
      const under = el.parentElement ? parseFloat(getComputedStyle(el.parentElement).paddingBottom) || 0 : 0;
      setPx(Math.round(el.offsetHeight + under));
    };
    const ro = new ResizeObserver(measure);
    ro.observe(el);
    return () => ro.disconnect();
  }, [ref]);
  return px;
}
