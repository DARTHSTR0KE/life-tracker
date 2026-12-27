// A title on one line: with large text, or on a narrow screen, it gets a little smaller before it
// takes a second line.
import { useLayoutEffect, useRef, type ReactNode } from 'react';
import css from './Fit.module.css';

export function Fit({ children, least = 0.74 }: { children: ReactNode; /** Not smaller than this; then it wraps. */ least?: number }) {
  const ref = useRef<HTMLSpanElement>(null);
  useLayoutEffect(() => {
    const el = ref.current;
    if (!el) return;
    const fit = () => {
      el.style.fontSize = '';
      el.style.whiteSpace = 'nowrap';
      const f = el.scrollWidth > el.clientWidth ? (el.clientWidth / el.scrollWidth) * 0.99 : 1;
      if (f < least) el.style.whiteSpace = '';
      else if (f < 1) el.style.fontSize = `${f}em`;
    };
    fit();
    void document.fonts?.ready.then(fit);
    if (typeof ResizeObserver === 'undefined' || !el.parentElement) return;
    let w = el.clientWidth;
    const ro = new ResizeObserver(() => {
      if (el.clientWidth === w) return;
      w = el.clientWidth;
      fit();
    });
    ro.observe(el);
    return () => ro.disconnect();
  }, [children, least]);
  return (
    <span ref={ref} className={css.fit}>
      {children}
    </span>
  );
}
