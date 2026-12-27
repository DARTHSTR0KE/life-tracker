// Holding something for a moment: two of the little secrets, a row of a task, and Plans in the bar.
import { useEffect, useMemo, useRef, type PointerEvent } from 'react';

const HOLD_MS = 550;
/** A finger is never quite still. */
const SLACK = 10;

export function useHold(onHold: () => void, ms = HOLD_MS) {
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
        id.current = window.setTimeout(() => fn.current(), ms);
      },
      onPointerMove: (e: PointerEvent) => Math.hypot(e.clientX - from.current[0], e.clientY - from.current[1]) > SLACK && stop(),
      onPointerUp: stop,
      onPointerCancel: stop,
      onPointerLeave: stop,
      onContextMenu: (e: { preventDefault: () => void }) => e.preventDefault(),
    };
  }, [ms]);
}

/** The same on something that also goes somewhere: the tap that ends the holding goes nowhere. */
export function useHoldLink(onHold: () => void, ms: number) {
  const held = useRef(false);
  const on = useHold(() => {
    held.current = true;
    onHold();
  }, ms);
  return useMemo(
    () => ({
      ...on,
      draggable: false,
      onPointerDown: (e: PointerEvent) => {
        held.current = false;
        on.onPointerDown(e);
      },
      onClick: (e: { preventDefault: () => void }) => {
        if (held.current) e.preventDefault();
        held.current = false;
      },
    }),
    [on],
  );
}
