// Holding something for a moment (two of the little secrets are found that way).
import { useEffect, useMemo, useRef, type PointerEvent } from 'react';

const HOLD_MS = 550;
/** A finger is never quite still. */
const SLACK = 10;

export function useHold(onHold: () => void) {
  const fn = useRef(onHold);
  fn.current = onHold;
  const id = useRef(0);
  const from = useRef<[number, number]>([0, 0]);
  useEffect(() => () => clearTimeout(id.current), []);
  return useMemo(() => {
    const stop = () => clearTimeout(id.current);
    return {
      onPointerDown: (e: PointerEvent) => {
        stop();
        from.current = [e.clientX, e.clientY];
        id.current = window.setTimeout(() => fn.current(), HOLD_MS);
      },
      onPointerMove: (e: PointerEvent) => Math.hypot(e.clientX - from.current[0], e.clientY - from.current[1]) > SLACK && stop(),
      onPointerUp: stop,
      onPointerCancel: stop,
      onPointerLeave: stop,
      onContextMenu: (e: { preventDefault: () => void }) => e.preventDefault(),
    };
  }, []);
}
